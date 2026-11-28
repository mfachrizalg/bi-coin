# compliance-run-20261128-02 compliance benchmark

Generated: 2026-11-28T17:38:04.599Z

One Caliper Fabric worker ran on the captured local host. Backend routes are covered by the correctness checks and excluded from the performance measurement.

## Functional correctness

Classification: **pass**. Executed 29/29 catalogued correctness scenarios; API authorization 222/222 cells passed; malformed-request validation 20/20 cells passed; bodyless action outcomes 38/38 passed; unresolved API checks 0. Overall conformance claim allowed: **true**.

## Fixed-rate ladder

Highest no-loss level: **75 ops/s**.

| Workload | Offered ops/s | Delivered ops/s | Achieved TPS | Success % | Failed / timeout / unresolved | Drain s | Min / median / p95 / max ms (n) | Label |
|---|---:|---:|---:|---:|---|---:|---|---|
| transfer-retail | 10 | 10.02 | 9.67 | 100.00 | 0/0/0 | 2.13 | 110.00/610.00/1027.00/2138.00 (601) | no-loss |
| transfer-retail | 25 | 25.02 | 24.15 | 100.00 | 0/0/0 | 2.15 | 115.00/331.00/504.00/2159.00 (1501) | no-loss |
| transfer-retail | 50 | 50.00 | 49.83 | 100.00 | 0/0/0 | 0.20 | 144.00/392.00/1289.00/1697.00 (3000) | no-loss |
| transfer-retail | 75 | 75.02 | 56.12 | 100.00 | 0/0/0 | 20.20 | 226.00/15406.00/22810.00/23386.00 (4501) | no-loss |
| transfer-retail | 100 | 94.45 | 50.41 | 81.88 | 1027/0/0 | 32.04 | 2.00/30258.00/36018.00/36803.00 (5667) | loss |

Each level is one Caliper launch at a fixed offered rate, in ascending order, with no warm-up, search or confirmation. Achieved TPS is verified transactions over the window plus the drain after it. Drain is reported, not a gate.

## Failure causes

| Workload | Offered ops/s | Failure class | Count | Validation code | Example diagnostic |
|---|---:|---|---:|---|---|
| transfer-retail | 100 | transaction-failure | 1027 | n/a | {"id":"782b9c5c98d0d26f95a5c0b1f3ace9db1e5a97e69eeb794e4efe65c2fc361faf","status":"failed","time_create":1795887435120,"time_final":1795887435407,"result":"","verified":true,"flags":0,"error_messages":[],"custom_data":{}} |

## Per-component resources

| Workload | Offered ops/s | Component | CPU mean / peak % | Memory mean / peak bytes | Network RX / TX delta bytes | Disk read / write delta bytes | Samples |
|---|---:|---|---:|---:|---:|---:|---:|
| transfer-retail | 10 | dev-peer0.distributor.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 4.04/4.74 | 9740083/10831790 | 4900000/4800000 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.centralbank.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 3.94/4.43 | 18650147/19828572 | 4900000/4800000 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.validator.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.00/0.02 | 5773232/5775557 | 400/400 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.enduser.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.00/0.01 | 1577058/1577058 | 300/400 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.distributor.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 4.52/5.17 | 12056177/13086228 | 9000000/3000000 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.centralbank.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 4.48/5.22 | 17859521/23718789 | 8000000/4000000 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.validator.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.00/0.01 | 7226786/7229932 | 300/400 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.enduser.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.00/0.20 | 5930991/5939134 | 400/500 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.centralbank.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.02 | 10007819/10010755 | 1000/1000 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.validator.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.16 | 5373952/5373952 | 400/500 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.distributor.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.18 | 8307623/8556380 | 1000/0 | 0/0 | 60 |
| transfer-retail | 10 | dev-peer0.enduser.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.19 | 4968153/4968153 | 400/400 | 0/0 | 60 |
| transfer-retail | 10 | bi-coin-cli | 0.00/0.06 | 606208/606208 | 0/0 | 0/0 | 60 |
| transfer-retail | 10 | bi-coin-peer0-validator | 3.13/6.49 | 211597394/212651213 | 6000000/1000000 | 0/20000000 | 60 |
| transfer-retail | 10 | bi-coin-peer0-distributor | 18.32/22.99 | 238163067/240857907 | 30000000/29999999.99999976 | 4000000/10000000 | 60 |
| transfer-retail | 10 | bi-coin-peer0-enduser | 3.10/5.21 | 162310827/164311859 | 6000000/1300000 | 300000/20000000 | 60 |
| transfer-retail | 10 | bi-coin-peer0-centralbank | 14.99/17.79 | 232018412/234251878 | 10000000/20000000 | 1000000/10000000 | 60 |
| transfer-retail | 10 | bi-coin-couchdb-validator | 19.90/108.77 | 78592868/114609357 | 1000000/2000000 | 20000000/40000000 | 60 |
| transfer-retail | 10 | bi-coin-couchdb-enduser | 19.92/114.38 | 116037168/180984218 | 900000/1300000 | 8000000/49999999.99999952 | 60 |
| transfer-retail | 10 | bi-coin-postgres | 0.13/3.61 | 32921267/34875638 | 0/0 | 0/0 | 60 |
| transfer-retail | 10 | bi-coin-orderer0-centralbank | 0.83/1.92 | 80174296/84945142 | 6000000/2000000 | 3200000/10000000 | 60 |
| transfer-retail | 10 | bi-coin-orderer2-centralbank | 1.24/5.24 | 58884882/81201725 | 4000000/10000000 | 100000/20000000 | 60 |
| transfer-retail | 10 | bi-coin-orderer1-centralbank | 1.00/2.29 | 62791352/82260787 | 6000000/20000000 | 4600000/10000000 | 60 |
| transfer-retail | 10 | bi-coin-couchdb-distributor | 23.12/113.45 | 70822396/106325606 | 2000000/2000000 | 38000000/40000000 | 60 |
| transfer-retail | 10 | bi-coin-couchdb-centralbank | 23.56/111.01 | 80412148/109995622 | 2000000/2000000 | 30000000/40000000 | 60 |
| transfer-retail | 10 | bi-coin-ca-centralbank | 0.00/0.00 | 7739190/7741637 | 0/0 | 0/0 | 60 |
| transfer-retail | 10 | bi-coin-ca-distributor | 0.00/0.00 | 5662870/5664408 | 0/0 | 0/0 | 60 |
| transfer-retail | 10 | bi-coin-ca-enduser | 0.00/0.00 | 5788140/5788140 | 0/0 | 0/0 | 60 |
| transfer-retail | 10 | bi-coin-ca-validator | 0.00/0.00 | 5799674/5799674 | 0/0 | 0/0 | 60 |
| transfer-retail | 10 | caliper-network-namespace | 0.00/0.00 | 0/0 | 14328145/14328145 | 0/0 | 60 |
| transfer-retail | 10 | caliper-client | 1.35/2.88 | 231399561/246685696 | 14328145/14328145 | 0/1699840 | 60 |
| transfer-retail | 25 | dev-peer0.distributor.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 9.91/11.39 | 11047010/14271119 | 11600000/11300000 | 400000/0 | 60 |
| transfer-retail | 25 | dev-peer0.centralbank.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 9.75/11.58 | 15713086/19576914 | 11600000/11400000 | 3700000/0 | 60 |
| transfer-retail | 25 | dev-peer0.validator.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.00/0.19 | 5812956/6360662 | 400/400 | 0/8000 | 60 |
| transfer-retail | 25 | dev-peer0.enduser.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.00/0.02 | 1487929/1577058 | 300/400 | 0/0 | 60 |
| transfer-retail | 25 | dev-peer0.distributor.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 10.91/12.56 | 12188822/13474202 | 21000000/7000000 | 0/29000 | 60 |
| transfer-retail | 25 | dev-peer0.centralbank.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 10.73/12.35 | 17228104/23037215 | 21000000/8000000 | 0/45000 | 60 |
| transfer-retail | 25 | dev-peer0.validator.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.01/0.46 | 7482079/7769948 | 400/400 | 2800000/10000 | 60 |
| transfer-retail | 25 | dev-peer0.enduser.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.00/0.02 | 5860212/5939134 | 400/500 | 0/24000 | 60 |
| transfer-retail | 25 | dev-peer0.centralbank.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.16 | 6727821/10010755 | 0/0 | 0/0 | 60 |
| transfer-retail | 25 | dev-peer0.validator.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.01 | 5388789/5603590 | 400/500 | 0/28000 | 60 |
| transfer-retail | 25 | dev-peer0.distributor.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.02 | 7449870/8330936 | 0/1000 | 0/10000 | 60 |
| transfer-retail | 25 | dev-peer0.enduser.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.02 | 4967943/5066719 | 500/500 | 0/0 | 60 |
| transfer-retail | 25 | bi-coin-cli | 0.00/0.06 | 606003/606208 | 0/0 | 0/0 | 60 |
| transfer-retail | 25 | bi-coin-peer0-validator | 6.00/8.47 | 209460047/216216371 | 14000000/3000000 | 1000000/40000000 | 60 |
| transfer-retail | 25 | bi-coin-peer0-distributor | 43.43/48.88 | 236424178/240753050 | 50000000/60000000.00000024 | 7000000/40000000 | 60 |
| transfer-retail | 25 | bi-coin-peer0-enduser | 6.06/8.47 | 161022826/164311859 | 14000000/2600000 | 3200000/39999999.99999976 | 60 |
| transfer-retail | 25 | bi-coin-peer0-centralbank | 35.84/40.71 | 230213113/237502464 | 40000000/40000000 | 3000000/50000000 | 60 |
| transfer-retail | 25 | bi-coin-couchdb-validator | 28.98/38.39 | 83477834/103567852 | 3000000/3000000 | 30000000/80000000 | 60 |
| transfer-retail | 25 | bi-coin-couchdb-enduser | 29.78/40.21 | 91111118/121215386 | 2200000/3200000 | 24000000/80000000 | 60 |
| transfer-retail | 25 | bi-coin-postgres | 0.05/0.91 | 39671300/45403341 | 0/0 | 300000/0 | 60 |
| transfer-retail | 25 | bi-coin-orderer0-centralbank | 2.06/2.93 | 67122146/75591844 | 14000000/4000000 | 600000.0000000075/40000000 | 60 |
| transfer-retail | 25 | bi-coin-orderer2-centralbank | 2.87/5.95 | 56964066/66259517 | 11000000/30000000 | 4000000/40000000 | 60 |
| transfer-retail | 25 | bi-coin-orderer1-centralbank | 2.29/3.27 | 56455681/68241326 | 14000000/30000000 | 400000/40000000 | 60 |
| transfer-retail | 25 | bi-coin-couchdb-distributor | 34.14/56.00 | 52708595/76126618 | 3000000/3000000 | 12000000/80000000 | 60 |
| transfer-retail | 25 | bi-coin-couchdb-centralbank | 34.17/57.90 | 83848157/100411638 | 3000000/3000000 | 29000000/70000000 | 60 |
| transfer-retail | 25 | bi-coin-ca-centralbank | 0.01/0.45 | 8654370/9064940 | 0/0 | 2400000/0 | 60 |
| transfer-retail | 25 | bi-coin-ca-distributor | 0.00/0.21 | 5622430/5660213 | 0/0 | 0/0 | 60 |
| transfer-retail | 25 | bi-coin-ca-enduser | 0.00/0.24 | 5789415/5803868 | 0/0 | 16000/0 | 60 |
| transfer-retail | 25 | bi-coin-ca-validator | 0.00/0.22 | 5797786/5812257 | 0/0 | 0/20000 | 60 |
| transfer-retail | 25 | caliper-network-namespace | 0.00/0.00 | 0/0 | 30039536/30039536 | 0/0 | 60 |
| transfer-retail | 25 | caliper-client | 3.76/14.61 | 241703595/258596864 | 30039536/30039536 | 73728/4489216 | 60 |
| transfer-retail | 50 | dev-peer0.distributor.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 13.17/16.62 | 11856598/13736346 | 17400000/15900000 | 800000/53000 | 60 |
| transfer-retail | 50 | dev-peer0.centralbank.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 12.99/17.10 | 14000062/15571354 | 17100000/15900000 | 1900000/0 | 60 |
| transfer-retail | 50 | dev-peer0.validator.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.00/0.03 | 5458100/5836374 | 300/500 | 0/61000 | 60 |
| transfer-retail | 50 | dev-peer0.enduser.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.00/0.02 | 1231920/1274020 | 400/500 | 0/90000 | 60 |
| transfer-retail | 50 | dev-peer0.distributor.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 17.03/21.77 | 11563347/12991857 | 39000000/11000000 | 5900000/57000 | 60 |
| transfer-retail | 50 | dev-peer0.centralbank.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 16.42/20.80 | 16191586/18528338 | 39000000/11000000 | 2999999.9999999963/0 | 60 |
| transfer-retail | 50 | dev-peer0.validator.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.00/0.02 | 7210428/7769948 | 400/400 | 0/0 | 60 |
| transfer-retail | 50 | dev-peer0.enduser.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.01/0.51 | 5670507/5791285 | 400/400 | 3400000/23000 | 60 |
| transfer-retail | 50 | dev-peer0.centralbank.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.01/0.58 | 5604866/5857346 | 0/1000 | 5900000/220000 | 60 |
| transfer-retail | 50 | dev-peer0.validator.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.01/0.43 | 5233198/5394924 | 300/399.99999999999636 | 2700000/0 | 60 |
| transfer-retail | 50 | dev-peer0.distributor.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.02 | 6780057/6798967 | 1000/0 | 0/0 | 60 |
| transfer-retail | 50 | dev-peer0.enduser.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.03/1.49 | 5048142/5124391 | 500/500 | 8600000/0 | 60 |
| transfer-retail | 50 | bi-coin-cli | 0.00/0.06 | 606071/606208 | 0/0 | 0/0 | 60 |
| transfer-retail | 50 | bi-coin-peer0-validator | 11.01/17.20 | 207142694/210449203 | 27000000/5000000 | 2000000/90000000 | 60 |
| transfer-retail | 50 | bi-coin-peer0-distributor | 70.53/80.86 | 236605932/240857907 | 100000000/120000000 | 23000000/100000000 | 60 |
| transfer-retail | 50 | bi-coin-peer0-enduser | 11.19/16.06 | 158334976/164731290 | 28000000/5000000 | 9800000/90000000 | 60 |
| transfer-retail | 50 | bi-coin-peer0-centralbank | 58.63/66.14 | 229564744/235615027 | 60000000/80000000 | 19000000/90000000 | 60 |
| transfer-retail | 50 | bi-coin-couchdb-validator | 61.30/75.99 | 86964350/115133645 | 4000000/6000000 | 54000000/190000000 | 60 |
| transfer-retail | 50 | bi-coin-couchdb-enduser | 62.79/79.55 | 89460485/134846874 | 4500000/6500000 | 50000000/180000000.00000048 | 60 |
| transfer-retail | 50 | bi-coin-postgres | 0.05/0.74 | 39041106/44742738 | 0/0 | 0/0 | 60 |
| transfer-retail | 50 | bi-coin-orderer0-centralbank | 4.19/5.48 | 73272568/83812680 | 28000000/7000000 | 99999.99999999255/70000000 | 60 |
| transfer-retail | 50 | bi-coin-orderer2-centralbank | 5.48/7.25 | 64187007/78244741 | 21000000/60000000 | 2700000/90000000 | 60 |
| transfer-retail | 50 | bi-coin-orderer1-centralbank | 4.75/6.18 | 65033208/80069263 | 28000000/70000000 | 3700000/70000000 | 60 |
| transfer-retail | 50 | bi-coin-couchdb-distributor | 70.16/104.39 | 51352262/62558044 | 8000000/7000000 | 11000000/180000000 | 60 |
| transfer-retail | 50 | bi-coin-couchdb-centralbank | 71.20/108.00 | 75002894/123941683 | 7000000/7000000 | 52000000/180000000 | 60 |
| transfer-retail | 50 | bi-coin-ca-centralbank | 0.00/0.01 | 9060745/9060745 | 0/0 | 0/0 | 60 |
| transfer-retail | 50 | bi-coin-ca-distributor | 0.00/0.01 | 5611979/5611979 | 0/0 | 0/0 | 60 |
| transfer-retail | 50 | bi-coin-ca-enduser | 0.00/0.01 | 5785413/5788140 | 0/0 | 0/0 | 60 |
| transfer-retail | 50 | bi-coin-ca-validator | 0.00/0.01 | 5791285/5791285 | 0/0 | 0/0 | 60 |
| transfer-retail | 50 | caliper-network-namespace | 0.00/0.00 | 0/0 | 55109736/55109736 | 0/0 | 60 |
| transfer-retail | 50 | caliper-client | 7.69/16.86 | 303570398/318889984 | 55109736/55109736 | 0/8450048 | 60 |
| transfer-retail | 75 | dev-peer0.distributor.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 11.98/14.45 | 10901485/12803113 | 21000000/17600000 | 4000000/0 | 60 |
| transfer-retail | 75 | dev-peer0.centralbank.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 11.94/14.49 | 14827913/15917384 | 21000000/18000000 | 2800000/0 | 60 |
| transfer-retail | 75 | dev-peer0.validator.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.00/0.22 | 5345029/5352980 | 400/400 | 0/0 | 60 |
| transfer-retail | 75 | dev-peer0.enduser.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.00/0.02 | 1184541/1188037 | 400/500 | 0/0 | 60 |
| transfer-retail | 75 | dev-peer0.distributor.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 17.36/20.02 | 12738800/14239662 | 53000000/11000000 | 7900000/0 | 60 |
| transfer-retail | 75 | dev-peer0.centralbank.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 16.95/22.02 | 21522896/23970447 | 53000000/11000000 | 3700000.0000000037/12000 | 60 |
| transfer-retail | 75 | dev-peer0.validator.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.00/0.26 | 6652166/6652166 | 400/500 | 0/0 | 60 |
| transfer-retail | 75 | dev-peer0.enduser.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.00/0.02 | 5595202/5595202 | 400/500 | 0/0 | 60 |
| transfer-retail | 75 | dev-peer0.centralbank.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.02 | 5525996/5525996 | 0/0 | 0/0 | 60 |
| transfer-retail | 75 | dev-peer0.validator.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.01 | 5188773/5206180 | 400/500 | 0/0 | 60 |
| transfer-retail | 75 | dev-peer0.distributor.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.01/0.45 | 6788673/6798967 | 0/0 | 0/0 | 60 |
| transfer-retail | 75 | dev-peer0.enduser.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.04 | 5099365/5124391 | 300/500 | 0/0 | 60 |
| transfer-retail | 75 | bi-coin-cli | 0.00/0.06 | 606208/606208 | 0/0 | 0/0 | 60 |
| transfer-retail | 75 | bi-coin-peer0-validator | 11.02/14.39 | 213268125/218208666 | 29000000/5000000 | 14000000/90000000 | 60 |
| transfer-retail | 75 | bi-coin-peer0-distributor | 84.87/95.41 | 263708126/313314509 | 120000000/150000000 | 11000000/90000000 | 60 |
| transfer-retail | 75 | bi-coin-peer0-enduser | 11.13/14.55 | 159137137/161270989 | 30000000/5000000 | 5700000/79999999.99999976 | 60 |
| transfer-retail | 75 | bi-coin-peer0-centralbank | 67.13/79.14 | 237191386/243059917 | 70000000/100000000 | 22000000/90000000 | 60 |
| transfer-retail | 75 | bi-coin-couchdb-validator | 63.32/82.78 | 104773015/129499136 | 4000000/7000000 | 16000000/170000000 | 60 |
| transfer-retail | 75 | bi-coin-couchdb-enduser | 64.37/85.37 | 77534331/88552243 | 4300000/6600000 | 28000000/160000000 | 60 |
| transfer-retail | 75 | bi-coin-postgres | 0.05/0.77 | 45172130/45329940 | 0/0 | 100000/10000000 | 60 |
| transfer-retail | 75 | bi-coin-orderer0-centralbank | 6.11/8.51 | 72162651/87954555 | 41000000/11000000 | 6000000/100000000 | 60 |
| transfer-retail | 75 | bi-coin-orderer2-centralbank | 7.73/10.02 | 67120573/86916465 | 31000000/80000000 | 300000/110000000 | 60 |
| transfer-retail | 75 | bi-coin-orderer1-centralbank | 6.57/8.26 | 68244821/89642762 | 41000000/80000000 | 2200000/110000000 | 60 |
| transfer-retail | 75 | bi-coin-couchdb-distributor | 76.93/107.51 | 59351848/66437775 | 8000000/7000000 | 24000000/160000000 | 60 |
| transfer-retail | 75 | bi-coin-couchdb-centralbank | 76.36/102.68 | 61332608/70327992 | 8000000/7000000 | 8000000/150000000 | 60 |
| transfer-retail | 75 | bi-coin-ca-centralbank | 0.00/0.01 | 8407552/9060745 | 0/0 | 0/0 | 60 |
| transfer-retail | 75 | bi-coin-ca-distributor | 0.00/0.00 | 5611979/5611979 | 0/0 | 0/0 | 60 |
| transfer-retail | 75 | bi-coin-ca-enduser | 0.00/0.02 | 5812257/5812257 | 0/0 | 0/0 | 60 |
| transfer-retail | 75 | bi-coin-ca-validator | 0.00/0.00 | 5791285/5791285 | 0/0 | 0/0 | 60 |
| transfer-retail | 75 | caliper-network-namespace | 0.00/0.00 | 0/0 | 79698252/79698252 | 0/0 | 60 |
| transfer-retail | 75 | caliper-client | 10.93/16.72 | 280937062/319864832 | 79698252/79698252 | 0/8282112 | 60 |
| transfer-retail | 100 | dev-peer0.distributor.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 10.99/15.35 | 11204751/13788774 | 21000000/18000000 | 100000/0 | 60 |
| transfer-retail | 100 | dev-peer0.centralbank.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 10.55/14.64 | 15345036/17605591 | 21000000/17000000 | 600000/0 | 60 |
| transfer-retail | 100 | dev-peer0.validator.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.03/0.95 | 5374197/5427429 | 400/500 | 3200000.0000000037/0 | 60 |
| transfer-retail | 100 | dev-peer0.enduser.bi-coin-rupiah-payments_2.0-4b9b566d2692c6bb6eafe7df3bf726e52b4dcc76b6b05db71eccebbf5c4f23b9 | 0.00/0.01 | 1127848/1450181 | 300/300 | 0/0 | 60 |
| transfer-retail | 100 | dev-peer0.distributor.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 16.14/23.54 | 13134987/14805893 | 57000000/11000000 | 100000/0 | 60 |
| transfer-retail | 100 | dev-peer0.centralbank.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 16.09/25.58 | 18682653/21736980 | 57000000/11000000 | 2600000/0 | 60 |
| transfer-retail | 100 | dev-peer0.validator.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.02/0.61 | 6652166/6652166 | 300/400 | 3100000/0 | 60 |
| transfer-retail | 100 | dev-peer0.enduser.bi-coin-rupiah-controls_2.0-d6fbd783590f3072b36871673456bb89e2fef653d6399367aa53eb081f3740c3 | 0.00/0.02 | 5595202/5595202 | 400/500 | 0/0 | 60 |
| transfer-retail | 100 | dev-peer0.centralbank.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.17 | 5525996/5525996 | 0/1000 | 0/0 | 60 |
| transfer-retail | 100 | dev-peer0.validator.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.02 | 5300552/5300552 | 400/500 | 0/0 | 60 |
| transfer-retail | 100 | dev-peer0.distributor.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.03 | 5689573/5689573 | 1000/1000 | 0/0 | 60 |
| transfer-retail | 100 | dev-peer0.enduser.bi-coin-rupiah-monetary_2.0-2060824896d8fdae100550033b43ff47235aa3bf9f4757cfcf735a968836e1bd | 0.00/0.02 | 5138075/5148508 | 400/500 | 0/0 | 60 |
| transfer-retail | 100 | bi-coin-cli | 0.00/0.06 | 606208/606208 | 0/0 | 0/0 | 60 |
| transfer-retail | 100 | bi-coin-peer0-validator | 9.29/13.64 | 204458339/206884045 | 24000000/4000000 | 0/70000000 | 60 |
| transfer-retail | 100 | bi-coin-peer0-distributor | 85.14/116.21 | 306926933/376543642 | 120000000/160000000 | 18000000/60000000 | 60 |
| transfer-retail | 100 | bi-coin-peer0-enduser | 9.39/13.08 | 158593625/162109850 | 24000000/4000000 | 300000/70000000 | 60 |
| transfer-retail | 100 | bi-coin-peer0-centralbank | 66.20/98.19 | 246018649/253545677 | 60000000/110000000 | 8000000/70000000 | 60 |
| transfer-retail | 100 | bi-coin-couchdb-validator | 76.56/105.50 | 167198938/203843174 | 3000000/5000000 | 47000000/170000000 | 60 |
| transfer-retail | 100 | bi-coin-couchdb-enduser | 79.45/112.66 | 67759331/82281759 | 3500000/5700000 | 35000000/190000000 | 60 |
| transfer-retail | 100 | bi-coin-postgres | 0.05/0.76 | 32495720/32505856 | 0/0 | 0/0 | 60 |
| transfer-retail | 100 | bi-coin-orderer0-centralbank | 6.53/11.58 | 72843526/87451238 | 43000000/12000000 | 0/120000000 | 60 |
| transfer-retail | 100 | bi-coin-orderer2-centralbank | 8.03/13.22 | 69215803/85752545 | 34000000/90000000 | 10100000/130000000.00000024 | 60 |
| transfer-retail | 100 | bi-coin-orderer1-centralbank | 6.82/12.47 | 75271329/94445240 | 45000000/60000000 | 100000/130000000 | 60 |
| transfer-retail | 100 | bi-coin-couchdb-distributor | 86.67/113.82 | 66069725/83697336 | 7000000/6000000 | 73000000/160000000 | 60 |
| transfer-retail | 100 | bi-coin-couchdb-centralbank | 86.50/104.86 | 64783472/82176901 | 7000000/6000000 | 39000000/160000000 | 60 |
| transfer-retail | 100 | bi-coin-ca-centralbank | 0.01/0.52 | 7842545/7847543 | 0/0 | 2600000/0 | 60 |
| transfer-retail | 100 | bi-coin-ca-distributor | 0.00/0.21 | 5611979/5611979 | 0/0 | 0/0 | 60 |
| transfer-retail | 100 | bi-coin-ca-enduser | 0.00/0.21 | 5812257/5812257 | 0/0 | 0/0 | 60 |
| transfer-retail | 100 | bi-coin-ca-validator | 0.00/0.23 | 5793662/5795480 | 0/0 | 10000/0 | 60 |
| transfer-retail | 100 | caliper-network-namespace | 0.00/0.00 | 0/0 | 86341943/86341943 | 0/0 | 60 |
| transfer-retail | 100 | caliper-client | 12.31/17.23 | 353641199/373235712 | 86341943/86341943 | 1638400/8081408 | 60 |

CPU and memory are mean and peak per component. Network and disk I/O are deltas over the measured window. Samples are collected once per second.

## Host and setup

CPU Intel(R) Core(TM) i7-7700HQ CPU @ 2.80GHz, 4 cores, 8 threads, governor performance. RAM 15.5 GiB. Swap used 5.22 GiB at start, 7.45 GiB at end. Load average at start 1.21/2.08/3.22, at end 19.99/16.91/15.46. Kernel Linux 7.3.6-300.fc45.x86_64.

Setup commit barrier: 81923 writes, 6085 waited for a lagging peer, 740.219 s waiting in total, longest 0.657 s.

Local observed result, single host, one worker, one repeat. Each level is one 60-second run at a fixed offered rate. Labels are descriptive: no-loss means nothing failed or timed out, a client-bound rate is a lower bound set by the single client, and loss means at least one transaction failed or timed out. The spread between repeats was not measured.

The experiment is single-host, one-worker, one repeat and short. It does not establish production capacity, cross-worker scaling, geographically distributed latency, or live sanctions effectiveness.
