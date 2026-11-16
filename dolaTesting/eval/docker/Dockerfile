# dola 評估用的執行環境：一台裝好 claude 的乾淨電腦。
# 題目、skill、token 都不放進 image；每次執行時才掛載 /work 與 /config、帶入環境變數。
FROM node:22-slim

# git：建基準點與看 diff；ca-certificates：連 Anthropic API；
# python3：一般開發機常見，agent 常順手拿來處理檔案（python-is-python3 讓 `python` 也能用）
RUN apt-get update \
 && apt-get install -y --no-install-recommends git ca-certificates python3 python-is-python3 \
 && rm -rf /var/lib/apt/lists/*

# 寫死版本，整批實驗用同一版 CLI；升版時改這裡並重建 image
RUN npm install -g @anthropic-ai/claude-code@2.1.325

ENV DISABLE_AUTOUPDATER=1 \
    CLAUDE_CONFIG_DIR=/config

# 用 root 時 claude 會拒絕 bypassPermissions，改用 node image 內建的一般使用者
USER node

# 從 Windows 掛進來的 /work 在容器內不屬於 node，git 會報 dubious ownership，所以設為信任
RUN git config --global user.name "eval" \
 && git config --global user.email "eval@local" \
 && git config --global --add safe.directory '*'

WORKDIR /work
