#!/bin/bash

# SAP JCo Bridge Server - Systemd Service Install Script
# 리눅스 시스템에 systemd 서비스로 등록

set -e

if [ "$EUID" -ne 0 ]; then 
    echo "Please run as root (use sudo)"
    exit 1
fi

# 현재 디렉토리
INSTALL_DIR=$(pwd)
SERVICE_NAME="sap-jco-bridge"

echo "======================================"
echo "Installing SAP JCo Bridge as systemd service"
echo "======================================"

# 1. 서비스 파일 생성
cat > /etc/systemd/system/${SERVICE_NAME}.service <<EOF
[Unit]
Description=SAP JCo Bridge Server
After=network.target

[Service]
Type=simple
User=${SUDO_USER:-$USER}
WorkingDirectory=${INSTALL_DIR}
Environment="NODE_ENV=production"
Environment="LD_LIBRARY_PATH=${INSTALL_DIR}/lib"
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=sap-jco-bridge

[Install]
WantedBy=multi-user.target
EOF

echo "✓ Service file created: /etc/systemd/system/${SERVICE_NAME}.service"

# 2. Systemd 리로드
systemctl daemon-reload
echo "✓ Systemd daemon reloaded"

# 3. 서비스 활성화
systemctl enable ${SERVICE_NAME}
echo "✓ Service enabled"

echo ""
echo "======================================"
echo "Installation completed!"
echo "======================================"
echo ""
echo "Usage:"
echo "  Start:   sudo systemctl start ${SERVICE_NAME}"
echo "  Stop:    sudo systemctl stop ${SERVICE_NAME}"
echo "  Status:  sudo systemctl status ${SERVICE_NAME}"
echo "  Logs:    sudo journalctl -u ${SERVICE_NAME} -f"
echo ""
