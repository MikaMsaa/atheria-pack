mkdir -p essais/mar; "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python test_marche.py -- "$(cygpath -m "$PWD")/essais/mar" > essais/mar/test.log 2>&1
grep -aE "^TEST|^NU|Error|Traceback|line " essais/mar/test.log | cut -c1-2500
