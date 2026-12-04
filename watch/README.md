# Carga no relógio (Connect IQ, Forerunner 165)

Tela: **tempo de treino** em cima, **FC** grande no meio, **calorias** e, menorzinho, as **reps** da série.
No descanso, a parte de baixo vira o cronômetro e o relógio vibra quando acaba.

| Botão | O que faz |
|---|---|
| START | começa o treino → termina a série (vira descanso) → começa a próxima |
| UP / DOWN | +1 / −1 rep (na série atual ou na que acabou de terminar) |
| BACK ou segurar UP | menu: continuar, tempo de descanso (60–180 s), salvar, descartar |

Grava uma atividade **Musculação** normal no Garmin Connect (tempo, FC, calorias, Body Battery,
carga de treino). Cada série vira uma volta, com as reps num campo extra. A Garmin não deixa apps
de terceiros gravarem as séries "oficiais" (nome do exercício) — isso continua no app do celular.

**Reps de perna:** o pulso quase não se mexe em máquina (extensora, flexora, leg press). Nesses,
use o "Contar reps" do celular apoiado na placa de pesos. Agachamento/afundo com halteres na mão
o relógio costuma pegar, porque o braço sobe e desce junto com o corpo.

## Compilar e instalar
1. Instale o **Connect IQ SDK Manager** (developer.garmin.com/connect-iq/sdk), entre com a conta
   Garmin, baixe o SDK mais novo e o aparelho **Forerunner 165**.
2. `.\compilar.ps1` gera `bin\Carga.prg` (ou `.\compilar.ps1 -Simular` para abrir no simulador).
3. Relógio no USB → Explorer → `Forerunner 165\Internal Storage\GARMIN\APPS` → copie o `Carga.prg`.

A chave `developer_key.der` assina o app; ela fica só neste PC (não vai para o git).
