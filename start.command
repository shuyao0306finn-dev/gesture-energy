#!/bin/zsh
cd "${0:A:h}"
demo_server_pid=''
function demo_ready() {
    python3 -c "import urllib.request; assert urllib.request.urlopen('http://127.0.0.1:8765/health', timeout=1).read() == b'gesture-energy'" 2>/dev/null
}
if ! demo_ready; then
    python3 server.py &
    demo_server_pid=$!
    trap 'if [[ -n "$demo_server_pid" ]]; then kill "$demo_server_pid" 2>/dev/null; fi' EXIT
    trap 'exit 0' INT TERM
    for demo_attempt in {1..30}; do
        demo_ready && break
        sleep 0.2
    done
    if ! demo_ready; then
        print '启动失败，请把此窗口的提示发给 Codex。'
        read '?按回车关闭。'
        exit 1
    fi
fi
/usr/bin/open -a /Applications/TouchDesigner.app "$PWD/GestureEnergy.toe"
/usr/bin/open -a Safari 'http://localhost:8765'
print '已打开手势 Demo。请在 Safari 点击“开启摄像头”。'
print '特效在 TD 中：进入 gesture_energy，右键 OUT_ENERGY，选择 View。'
if [[ -n "$demo_server_pid" ]]; then
    print '使用期间请保留此窗口，结束时按 Control+C 停止本地服务。'
    wait "$demo_server_pid"
fi
