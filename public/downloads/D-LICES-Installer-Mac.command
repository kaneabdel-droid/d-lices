#!/bin/bash
set -e
APP_NAME="D-lices"
URL="https://d-lices.dembasolution.com/"
APP_BUNDLE="\C:\Users\PC/Applications/\.app"
mkdir -p "\/Contents/MacOS"
cat > "\/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>\</string>
  <key>CFBundleIdentifier</key><string>com.dembasolution.dlices</string>
  <key>CFBundleExecutable</key><string>launch</string>
  <key>CFBundlePackageType</key><string>APPL</string>
</dict></plist>
EOF
cat > "\/Contents/MacOS/launch" <<EOF
#!/bin/bash
open "\"
EOF
chmod +x "\/Contents/MacOS/launch"
ln -sfn "\" "\C:\Users\PC/Desktop/\.app"
open "\"
echo "Installation de \ terminee !"
