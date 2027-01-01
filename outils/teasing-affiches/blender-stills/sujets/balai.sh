for d in h h2; do echo "== $d"; DISP=$d BALAI=1 ./test_ra3.sh; cp essais/ra3/test_hA.png essais/ra3/$d-A.png;cp essais/ra3/test_hB.png essais/ra3/$d-B.png; done
