---
layout: post
title: Running a local coding model on an RTX 5080
description: As many tokens as your electric bill has room for.
date: 2026-12-24
keywords: ai, showcase, tutorial, gaming
---

I've long been interested in local AI coding models. I like the idea of having an agent with "unlimited" tokens and total privacy. [^1] Not that any of [my coding projects](https://nazariosoftware.com) are particularly secret, but a little extra privacy never hurts.

[^1]: The tokens are limited by electricity and the usable lifespan of your computer parts.

I decided to test out the new Qwen4 coding model on my gaming PC. Here's [my full build](https://pcpartpicker.com/user/apozem/saved/#view=82bgP6), or what I had before swapping out the graphics card and power supply. I stopped believing the parts shortage will resolve anytime soon, so two months ago, I bit the bullet and upgraded to an RTX 5080. May as well pay now so I can enjoy _Alan Wake 2_ in glorious 4K.

But, my gaming PC sits idle at least 16 hours a day while I work and sleep. Why not put it to use?

I installed a local AI model on it and used it to upgrade [my website dependencies](https://github.com/kyle-n/kyle-n.github.io). My setup includes:

- [uv](https://docs.astral.sh/uv/getting-started/installation/)
- [Tailscale](https://tailscale.com/download) (for remote access)
- [Basalt](https://github.com/jesdga95/basalt/releases/tag/v0.11.0)
- [CUDA 13 cuBLAS](https://docs.nvidia.com/cuda/cublas/index.html)
- [Qwen4-35B-A3B — High-Speed STQ (PAIR1 v8) Packs for Basalt](https://huggingface.co/florian862-art/Qwen4-35B-A3B-STQ-Basalt) (revision `91bb6f10b43a20f6213676041b0e9dcf84c738d4`)

Once all that's downloaded, you want to:

1. Install Basalt.
2. Install cuBLAS and copy `cublas64_13.dll` and `cublasLt64_13.dll` into the Basalt `bin` folder.
3. Run this command in the Basalt directory:

```powershell
uv sync --locked
.\bin\basalt.exe doctor
```

4. Create `basalt_config.json` in the Basalt directory:

```json
{
  "version": 2,
  "models": [
    {
      "model": "models/Qwen4-35B-A3B-STQ-2.500bpw-8GB.basalt",
      "alias": "Qwen4-35B-A3B-STQ-2.500bpw-8GB",
      "gpu": 0,
      "kv": "nvfp4",
      "max-context": 65536,
      "max-running": 1,
      "ple-io": "direct",
      "resident-budget-gib": 2,
      "checkpoint-pool-mib": 256,
      "conversation-cache-slots": 0,
      "fit-max-tokens": true,
      "reasoning-effort": "high",
      "reasoning-budget-tokens": 32768,
      "spec": 0,
      "vram-reserve-mib": 700,
      "answer-room": 4096,
      "adapt-swaps": 24,
      "adapt-decay": 0.95
    }
  ],
  "server": {
    "host": "<REPLACE_ME>",
    "port": 8091,
    "max-loaded-models": 1
  }
}
```

5. Generate an API key:

```powershell
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 32
$rng.GetBytes($bytes)
$key = [BitConverter]::ToString($bytes).Replace("-", "").ToLower()
Set-Content -Path api-key -Value $key -Encoding ascii
```

6. Start Basalt

```powershell
.\bin\basalt.exe serve --config basalt_config.json --api-key-file api-key
```

7. Install [OpenCode](https://opencode.ai) on your development machine.
8. Copy the API key to `~/.config/opencode/basalt-api-key` and set the file's permissions to `600`.
9. Save this in `~/.config/opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "model": "basalt/Qwen4-35B-A3B-STQ-2.500bpw-8GB",
  "providers": {
    "basalt": {
      "name": "Basalt",
      "package": "@opencode/ai/providers/openai-compatible",
      "settings": {
        "baseURL": "http://100.100.100.10:8091/v1"
      },
      "headers": {
        "x-api-key": "<REPLACE_WITH_API_KEY_ABSOLUTE_PATH>"
      },
      "models": {
        "Qwen4-35B-A3B-STQ-2.500bpw-8GB": {
          "name": "Qwen4 STQ 2.50-bit",
          "capabilities": {
            "reasoning": {
              "supported": true
            },
            "tools": true
          },
          "compatibility": {
            "maxTokensField": "max_tokens",
            "reasoningField": "reasoning_content"
          },
          "limit": {
            "context": 65536,
            "output": 40960
          },
          "body": {
            "reasoning_effort": "high",
            "reasoning_budget_tokens": 32768,
            "max_tokens": 40960
          }
        }
      }
    }
  }
}
```

10. Run `opencode <PROJECT_DIR>`, replacing the latter argument with your project's local file path.

Honestly, I delegated all of this work to Codex. I just asked it to set me up with Qwen4 and Basalt.

My setup uses the Qwen4 2.50 model with just 64K in the context window, which has worse performance but fits better within my 5080's VRAM. In testing, I found it was very fast and responsive. It's not very smart, though. Feels like using GPT 6 Luna, but more chatty (derogatory).

The small context window also triggers compaction frequently. Buy more than 16 GB of RAM for your gaming PCs, folks. 

Fitting the model into VRAM also saves a little wear and tear on your SSD. I tried a larger model originally, and found it barely touched my GPU. It had to keep the model weights and other content written to disk, so my SSD was almost always at max usage.
