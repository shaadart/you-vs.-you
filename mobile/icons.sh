#!/bin/sh
# Phone app icons from the desktop ones (packaging/make_icons.py). Needs ImageMagick 7.
# Android adaptive icon: the pawn (logo-graphite.png) on the Graphite ground #191917.
set -e
cd "$(dirname "$0")"
src=../packaging/icons
res=android/app/src/main/res
for d in mdpi:48:108 hdpi:72:162 xhdpi:96:216 xxhdpi:144:324 xxxhdpi:192:432; do
  name=${d%%:*}; rest=${d#*:}; legacy=${rest%%:*}; fg=${rest#*:}
  magick $src/icon.png -resize ${legacy}x${legacy} $res/mipmap-$name/ic_launcher.png
  magick $src/icon.png -resize ${legacy}x${legacy} \
    \( -size ${legacy}x${legacy} xc:none -fill white -draw "circle $((legacy/2)),$((legacy/2)) $((legacy/2)),0" \) \
    -compose DstIn -composite $res/mipmap-$name/ic_launcher_round.png
  # adaptive foreground: the visible 72dp of 108dp, the pawn inside it
  inner=$((fg * 66 / 100))
  magick -size ${fg}x${fg} xc:none \( $src/logo-graphite.png -resize ${inner}x${inner} \) \
    -gravity center -composite $res/mipmap-$name/ic_launcher_foreground.png
done
sed -i 's|<color name="ic_launcher_background">.*</color>|<color name="ic_launcher_background">#191917</color>|' \
  $res/values/ic_launcher_background.xml
# iOS: one 1024px opaque icon
magick $src/icon.png -background '#191917' -alpha remove -alpha off \
  ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png
# Splash: the pawn on Paper (#F3F0E9, capacitor.config.json backgroundColor), every size kept
for f in $(find $res -name splash.png) ios/App/App/Assets.xcassets/Splash.imageset/*.png; do
  wh=$(magick identify -format '%wx%h' "$f"); w=${wh%x*}; h=${wh#*x}
  s=$(( (w < h ? w : h) / 3 ))
  magick -size "$wh" xc:'#F3F0E9' \( $src/logo-paper.png -resize ${s}x${s} \) -gravity center -composite \
    -alpha off "$f"
done
