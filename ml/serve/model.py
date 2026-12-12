"""Hugging Face base model + Adaption LoRA adapter for label scoring. Imported only when serving (needs torch).

The prompt is encoded once; each label is then scored from a copy of the cached state, so scoring N labels costs
about one forward pass over the prompt plus N short continuations.
"""
import copy
from pathlib import Path

import torch
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer


class LoraLabelScorer:
    def __init__(self, base_model: str, adapter_dir: str, device: str, dtype: str) -> None:
        adapter = Path(adapter_dir)
        if not (adapter / "adapter_config.json").is_file():
            raise RuntimeError(f"RISK_ADAPTER_DIR has no adapter_config.json: {adapter}")
        tokenizer_source = adapter if (adapter / "tokenizer_config.json").is_file() else base_model
        base = AutoModelForCausalLM.from_pretrained(base_model, dtype=getattr(torch, dtype))
        model = PeftModel.from_pretrained(base, str(adapter))
        self._init(AutoTokenizer.from_pretrained(tokenizer_source), model, device,
                   f"{base_model}+{adapter.parent.name}")

    @classmethod
    def from_parts(cls, tokenizer, model, device: str, model_id: str) -> "LoraLabelScorer":
        scorer = cls.__new__(cls)
        scorer._init(tokenizer, model, device, model_id)
        return scorer

    def _init(self, tokenizer, model, device: str, model_id: str) -> None:
        self.tokenizer = tokenizer
        self.device = torch.device(device)
        self.model = model.to(self.device).eval()
        self.model_id = model_id

    def prefix_ids(self, prompt: str) -> list[int]:
        messages = [{"role": "user", "content": prompt}]
        if self.tokenizer.chat_template:
            text = self.tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True,
                                                      enable_thinking=False)
            return self.tokenizer(text, add_special_tokens=False)["input_ids"]
        return self.tokenizer(prompt)["input_ids"]

    @torch.inference_mode()
    def label_logprobs(self, prompt: str, labels: tuple[str, ...]) -> dict[str, float]:
        prefix = torch.tensor([self.prefix_ids(prompt)], device=self.device)
        out = self.model(input_ids=prefix, use_cache=True)
        first = torch.log_softmax(out.logits[0, -1].float(), dim=-1)
        scores: dict[str, float] = {}
        for label in labels:
            ids = self.tokenizer(label, add_special_tokens=False)["input_ids"]
            total = first[ids[0]].item()
            if len(ids) > 1:
                cont = self.model(input_ids=torch.tensor([ids[:-1]], device=self.device),
                                  past_key_values=copy.deepcopy(out.past_key_values), use_cache=True)
                steps = torch.log_softmax(cont.logits[0].float(), dim=-1)
                total += sum(steps[i, tok].item() for i, tok in enumerate(ids[1:]))
            scores[label] = total
        return scores
