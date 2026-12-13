#!/bin/bash
# Run from the project root with ffmpeg. All inputs are existing web films.
set -eu
mkdir -p media/details
still() {
  ffmpeg -nostdin -v error -y -ss "$2" -i "assets/video/$1.mp4" -frames:v 1 -q:v 2 "media/details/$3.jpg"
}
silent() {
  ffmpeg -nostdin -v error -y -ss "$2" -i "assets/video/$1.mp4" -t "$3" -an -vcodec libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart "media/details/$4.mp4"
}
still apple-relax-favourite-son 19.38 favourite
still apple-relax-favourite-son 23.39 brother
silent apple-relax-favourite-son 21.89 1.52 focus
silent apple-relax-matchmaker 17.2 4.35 groom
still apple-relax-matchmaker 17.2 groom
still lr-journey-rediscovery 13.5 airport
still lr-journey-rediscovery 121.5 road
still lr-journey-rediscovery 184.5 engineer
still lr-ramadan-2019 1.2 height
ffmpeg -nostdin -v error -y -ss 1.2 -i assets/video/lr-ramadan-2019.mp4 -t 4.8 -an -vf 'fps=12,scale=960:-2' -g 1 -c:v libx264 -crf 23 -movflags +faststart media/details/lower.mp4
for lang in en ar; do
  ffmpeg -nostdin -v error -y -ss 1.03 -i "assets/video/apple-health-$lang.mp4" -t 7.52 -vf 'scale=960:-2' -c:v libx264 -crf 20 -c:a aac -b:a 128k -movflags +faststart "media/details/coffee-$lang.mp4"
done
for version in velar-vr velar-vr-2; do
  ffmpeg -nostdin -v error -y -i "assets/video/$version.mp4" -vf 'v360=input=eac:output=equirect:w=1600:h=800:interp=cubic' -c:v libx264 -threads 5 -preset veryfast -crf 21 -pix_fmt yuv420p -c:a copy -movflags +faststart "media/details/$version.mp4"
done
