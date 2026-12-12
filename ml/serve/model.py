"""Hugging Face base model + Adaption LoRA adapter, scored on CPU. Imported only when serving (needs torch)."""
from pathlib import Path

import torch
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer


class LoraLabelScorer:
    def __init__(self, base_model: str, adapter_dir: str) -> None:
        adapter = Path(adapter_dir)
        if not (adapter / "adapter_config.json").is_file():
            raise RuntimeError(f"RISK_ADAPTER_DIR has no adapter_config.json: {adapter}")
        tokenizer_source = adapter if (adapter / "tokenizer_config.json").is_file() else base_model
        self.tokenizer = AutoTokenizer.from_pretrained(tokenizer_source)
        base = AutoModelForCausalLM.from_pretrained(base_model, torch_dtype=torch.float32)
        self.model = PeftModel.from_pretrained(base, str(adapter)).eval()
        self.model_id = f"{base_model}+{adapter.parent.name}"

    def _prefix_ids(self, prompt: str) -> list[int]:
        messages = [{"role": "user", "content": prompt}]
        if self.tokenizer.chat_template:
            text = self.tokenizer.apply_chat_template(messages, tokenize=False, add_generation_prompt=True,
                                                      enable_thinking=False)
            return self.tokenizer(text, add_special_tokens=False)["input_ids"]
        return self.tokenizer(prompt)["input_ids"]

    @torch.inference_mode()
    def label_logprobs(self, prompt: str, labels: tuple[str, ...]) -> dict[str, float]:
        prefix = self._prefix_ids(prompt)
        label_ids = [self.tokenizer(label, add_special_tokens=False)["input_ids"] for label in labels]
        width = len(prefix) + max(len(ids) for ids in label_ids)
        pad = self.tokenizer.pad_token_id if self.tokenizer.pad_token_id is not None else 0
        rows = [prefix + ids + [pad] * (width - len(prefix) - len(ids)) for ids in label_ids]
        mask = [[1] * (len(prefix) + len(ids)) + [0] * (width - len(prefix) - len(ids)) for ids in label_ids]
        logits = self.model(input_ids=torch.tensor(rows), attention_mask=torch.tensor(mask)).logits
        logprobs = torch.log_softmax(logits.float(), dim=-1)
        scores: dict[str, float] = {}
        for row, (label, ids) in enumerate(zip(labels, label_ids, strict=True)):
            positions = range(len(prefix) - 1, len(prefix) - 1 + len(ids))
            scores[label] = sum(logprobs[row, pos, tok].item() for pos, tok in zip(positions, ids, strict=True))
        return scores
