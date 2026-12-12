# Raksha risk model

One small fine-tuned model behind the backend's `RiskService`, used for two tasks:

| Task | Input | Labels |
|---|---|---|
| `SCAM_CALL` (Scam Shield) | Call transcript (Hindi, Hinglish, English) | `SCAM_DIGITAL_ARREST`, `SCAM_FAKE_KYC`, `SCAM_COURIER_CUSTOMS`, `SCAM_LOTTERY`, `SCAM_RELATIVE_IMPERSONATION`, `SUSPICIOUS`, `SAFE_BANK`, `SAFE_DELIVERY`, `SAFE_OTHER` |
| `PRICE_RISK` (Weather Cover) | Occupation, district, peril, weekly income, cover amount | `BAND_1`–`BAND_5` (refusals are exact rules in the backend, see below) |

The contract (labels and prompt templates) lives in `common/labels.py`. The backend keeps an identical copy at `backend/app/services/risk_labels.py`, and a test fails if the two differ.

**Why pricing refusals aren't model labels.** The invented pricing data labelled refusals inconsistently. 253 rows had cover above 12 weeks of income, but only 6 were labelled `REFUSE_OVER_INSURED`, and some rows with that label had cover of only 1.2 weeks of income. Affordability is arithmetic that a 0.8B model does unreliably. So over-insured, unaffordable and certain-loss are exact rules in Phase 6 (`policy_service`, thresholds in `.env`). `prepare_dataset.py` sets those rows aside, and the model learns only the risk band.

## Pipeline (Adaption)
1. **Data.** `generate_dataset.py` uses Adaption *Invent a Dataset* to create two instruction datasets: 800 scam-call rows and 700 pricing rows, about 150 credits. The full prompts are `SCAM_PROMPT` and `PRICE_PROMPT` in that file. Run it without `--confirm` to see the estimate only.
2. **Clean.** `prepare_dataset.py` checks every row against the contract, repairs or drops bad labels, removes duplicates, and re-renders the prompts with the canonical templates. It then makes a stratified split: about 15% goes to `data/holdout.jsonl`, which is never uploaded, and the rest to `data/train.jsonl`. The report is written to `eval/dataset_report.json`.
3. **Train.** `train.py start --confirm` uploads `train.jsonl` as a raw instruction dataset and launches **AutoScientist** with LoRA SFT on `Qwen/Qwen3.5-0.8B` (at most 2 iterations, no augmentation). `train.py status` polls the run, and `train.py download` fetches the best checkpoint. Runs are recorded in `runs.json`.
4. **Serve.** Adaption doesn't host AutoScientist checkpoints, so we serve the LoRA adapter ourselves: `uv run --group serve python -m serve`, on port `RISK_MODEL_PORT`. `POST /score {task, input}` scores every allowed label's log-likelihood and returns a softmax over them. The labels and probabilities therefore come from the model itself, not from parsing free-form text.
5. **Evaluate.** `evaluate.py` sends the holdout set to `/score` and writes `eval/results.json` and the table below. The quality gate is scam-detection recall ≥ 0.85 and pricing macro-F1 ≥ 0.70. If it fails, we retrain on `google/gemma-3-4b-it`.

## Results
<!-- METRICS:BEGIN -->
Pending: the training run has not finished yet.
<!-- METRICS:END -->

## Setup
- Copy `.env.example` to `.env`. Every key is required by the script that reads it.
- `uv sync` installs the script and test dependencies. `uv sync --group serve` adds torch, transformers and peft for serving.
- `uv run pytest`
