set -x
P=com.edward.homeplanner; D=/data/data/$P; mkdir -p shots
shot(){ sleep ${2:-3}; adb exec-out screencap -p > shots/$1.png; }
adb root; sleep 4; adb wait-for-device
adb install old.apk; adb shell pm grant $P android.permission.POST_NOTIFICATIONS
adb shell am start -W -n $P/.MainActivity; sleep 20; adb shell am force-stop $P; sleep 2
adb push ci/state.json /data/local/tmp/state.json
U=$(adb shell stat -c %u:%g $D/files | tr -d '\r'); adb shell ls -la $D $D/files; adb shell "cp /data/local/tmp/state.json $D/files/state.json && chown $U $D/files/state.json && restorecon $D/files/state.json"
adb shell am start -W -n $P/.MainActivity; shot 0_old 8; adb shell am force-stop $P
adb install -r new.apk || { echo INSTALLFAIL; exit 1; }
sleep 75
adb logcat -c
adb shell am start -W -n $P/.MainActivity; shot 1_today 9
S=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1); W=${S%x*}; H=${S#*x}; Y=$((H-120))
Y=$((H-190))
for i in 3 4 1 2 3 0; do adb shell input tap $((W*(2*i+1)/10)) $Y; shot 2_tab$i 3; adb shell pidof $P; done
adb push ci/receipt.jpg /sdcard/Pictures/receipt.jpg
adb shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Pictures/receipt.jpg; sleep 3
ID=$(adb shell content query --uri content://media/external/images/media --projection _id | grep -oE '_id=[0-9]+' | tail -1 | cut -d= -f2)
adb shell "cp /sdcard/Pictures/receipt.jpg $D/cache/t.jpg && chown $U $D/cache/t.jpg && restorecon $D/cache/t.jpg"
adb shell am start -W -a android.intent.action.SEND -t image/jpeg --eu android.intent.extra.STREAM file://$D/cache/t.jpg -n $P/.MainActivity; shot 3_busy 2; shot 3_receipt 25; shot 3_late 125; adb shell input swipe 500 1600 500 500; shot 3_receiptb 2
adb shell input keyevent 4; sleep 2
adb shell dumpsys alarm | grep -c "$P" > shots/log.txt
adb shell cat $D/shared_prefs/widget.xml | head -c 60 >> shots/log.txt; echo >> shots/log.txt
adb shell cat $D/shared_prefs/reminders.xml | head -c 60 >> shots/log.txt; echo >> shots/log.txt
adb shell "cat $D/files/state.json" | head -c 200 >> shots/log.txt; echo >> shots/log.txt
adb logcat -d | grep -iE "W homeplanner|FATAL|E AndroidRuntime|render process|am_kill|has died|Killing .*homeplanner|CONSOLE|Force finishing|moveTaskToBack|finish.*homeplanner" | cut -c1-240 | tail -60 >> shots/log.txt
ls -la new.apk >> shots/log.txt
