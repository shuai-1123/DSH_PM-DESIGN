#!/bin/bash
set -euo pipefail
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
PID="$1"
ZIP="$2"
DEST="$3"
STAGING="$4"
LOG="$5"
VER="$6"
mkdir -p "$(dirname "$LOG")"
exec >>"$LOG" 2>&1
WORK=""
BACKUP=""
REPLACED=0
COMMITTED=0

relaunch() {
  local attempt
  for attempt in 1 2 3; do
    if open -n "$DEST"; then return 0; fi
    sleep 2
  done
  return 1
}
cleanup() {
  local result=$?
  trap - EXIT
  if [ "$COMMITTED" -eq 0 ] && [ -n "$BACKUP" ] && [ -d "$BACKUP" ]; then
    echo "Restoring previous application"
    if [ "$REPLACED" -eq 1 ]; then rm -rf "$DEST" || true; fi
    if mv "$BACKUP" "$DEST"; then
      relaunch || true
    else
      echo "Restore failed; previous application retained at $BACKUP"
      WORK=""
    fi
  fi
  if [ -n "$WORK" ]; then rm -rf "$WORK" || true; fi
  if [ "$result" -ne 0 ]; then
    echo "FAIL: update stopped (exit $result), log: $LOG"
    osascript - "$LOG" <<'APPLESCRIPT' || true
on run argv
  display dialog "更新未完成，已尝试恢复旧版本。请查看日志：" & item 1 of argv buttons {"好"} default button 1 with title "PM Design 更新"
end run
APPLESCRIPT
  fi
  exit "$result"
}
trap cleanup EXIT
fail() { echo "FAIL: $*"; exit 1; }
echo "install start $(date) ver=$VER dest=$DEST"

EXTRACT="$STAGING/extract"
mkdir -p "$EXTRACT"
ditto -x -k "$ZIP" "$EXTRACT" || fail "无法解压更新包"
NEWAPP="$EXTRACT/PM Design.app"
[ -d "$NEWAPP" ] || fail "更新包内没有 PM Design.app"
# All bundle resources, including update-config.json, are sealed by codesign.
# Do not rewrite resources or strip attributes after signing.
codesign --verify --deep --strict "$NEWAPP" || fail "更新包签名无效"
spctl --assess --type execute "$NEWAPP" || fail "更新包未通过 macOS 安全检查"
[ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$NEWAPP/Contents/Info.plist")" = "ai.pmdesign.desktop" ] || fail "更新包应用标识不匹配"
[ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$NEWAPP/Contents/Info.plist")" = "$VER" ] || fail "更新包版本不匹配"

DEST_PARENT=$(dirname "$DEST")
[ -d "$DEST" ] && [ ! -L "$DEST" ] || fail "当前应用路径无效"
[ -w "$DEST_PARENT" ] || fail "安装目录不可写，请使用 DMG 手动安装"
# Prepare on the destination volume, then rename; retain the old app for rollback.
WORK=$(mktemp -d "$DEST_PARENT/.pm-design-update.XXXXXX")
CANDIDATE="$WORK/PM Design.app"
ditto "$NEWAPP" "$CANDIDATE" || fail "复制新版本失败"
codesign --verify --deep --strict "$CANDIDATE" || fail "复制后签名校验失败"
# Signal only after the candidate is fully prepared and verified.
# The running application stays open until this point.
echo "prepared $(date)"
: > "$STAGING/ready"
# Never replace an application that is still running after the deadline.
for ((i=0; i<120; i++)); do
  if ! kill -0 "$PID" 2>/dev/null; then break; fi
  sleep 0.25
done
if kill -0 "$PID" 2>/dev/null; then fail "旧应用仍在运行，取消替换"; fi

BACKUP="$WORK/previous.app"
mv "$DEST" "$BACKUP" || fail "无法备份旧版本"
mv "$CANDIDATE" "$DEST" || fail "无法替换应用"
REPLACED=1
relaunch || fail "无法启动新版本"
COMMITTED=1
echo "install ok $(date); launch request accepted"
rm -rf "$STAGING" || true
