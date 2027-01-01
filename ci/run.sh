set -x
P=com.edward.homeplanner; D=/data/data/$P; mkdir -p shots
shot(){ sleep ${2:-3}; adb exec-out screencap -p > shots/$1.png; }
adb root; sleep 4; adb wait-for-device
adb install old.apk; adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell am start -W -n $P/.MainActivity; sleep 8; adb shell am force-stop $P
adb push ci/state.json /data/local/tmp/state.json
U=$(adb shell stat -c %u:%g $D/files | tr -d '\r'); adb shell "cp /data/local/tmp/state.json $D/files/state.json && chown $U $D/files/state.json && restorecon $D/files/state.json"
adb shell am start -W -n $P/.MainActivity; shot 0_old 8; adb shell am force-stop $P
adb install -r new.apk || { echo INSTALLFAIL; exit 1; }
adb logcat -c
adb shell am start -W -n $P/.MainActivity; shot 1_today 9
S=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${S%x*}; H=${S#*x}; Y=$((H-120))
for i in 1 2 3 4; do adb shell input tap $((W*(2*i+1)/10)) $Y; shot 2_tab$i 2; done
adb push ci/receipt.jpg /sdcard/Pictures/receipt.jpg
adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/receipt.jpg; sleep 3
ID=$(adb shell content query --uri content://media/external/images/media --projection _id | grep -oE '_id=[0-9]+' | tail -1 | cut -d= -f2)
adb shell am start -W -a android.intent.action.SEND -t image/jpeg --eu android.intent.extra.STREAM content://media/external/images/media/$ID --grant-read-uri-permission -n $P/.MainActivity; shot 3_receipt 20
adb shell input keyevent 4; sleep 2
adb shell dumpsys alarm | grep -c "$P" > shots/log.txt
adb shell cat $D/shared_prefs/widget.xml | head -c 600 >> shots/log.txt; echo >> shots/log.txt
adb shell cat $D/shared_prefs/reminders.xml | head -c 1500 >> shots/log.txt; echo >> shots/log.txt
adb shell "cat $D/files/state.json" | head -c 200 >> shots/log.txt; echo >> shots/log.txt
adb logcat -d | grep -E "AndroidRuntime|FATAL|chromium.*(CONSOLE|Uncaught)|homeplanner.*(Exception|Error)" | head -40 >> shots/log.txt
ls -la new.apk >> shots/log.txt
