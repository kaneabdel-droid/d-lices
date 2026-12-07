#!/usr/bin/env bash
set -e
URL="https://d-lices.dembasolution.com/"
DESKTOP="\C:\Users\PC/.local/share/applications/d-lices.desktop"
mkdir -p "\C:\Users\PC/.local/share/applications"
cat > "\" <<EOF
[Desktop Entry]
Type=Application
Name=D-lices
Comment=Gestion Boulangerie & Patisserie — Demba Solution
Exec=xdg-open \
Terminal=false
Categories=Office;Utility;
EOF
chmod +x "\"
[ -d "\C:\Users\PC/Desktop" ] && cp "\" "\C:\Users\PC/Desktop/d-lices.desktop" && chmod +x "\C:\Users\PC/Desktop/d-lices.desktop"
xdg-open "\" >/dev/null 2>&1 || true
echo "Installation de D-lices terminee !"
