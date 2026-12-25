#!/bin/bash
# 23/12 : donneur v3b puis rendus 4K, priorite basse pour Blender
cd "$(dirname "$0")"
( while true; do powershell -NoProfile -Command "Get-Process blender -EA 0 | % { \$_.PriorityClass='BelowNormal' }" >/dev/null 2>&1; sleep 20; done ) & W=$!
bash donneur_paxb.sh > essais/paxb_donneur.log 2>&1
powershell -NoProfile -ExecutionPolicy Bypass -File job_paxb.ps1 > essais/paxb_job.log 2>&1
kill $W; echo FINI
