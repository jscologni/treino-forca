import Toybox.Lang;
import Toybox.Math;

// Contador de repetições pelo acelerômetro do relógio (25 Hz).
// É a mesma lógica de src/lib/contador.ts (testada lá com sinais simulados):
// dois canais rodam juntos — "giro" (a direção da gravidade muda: o braço gira) e
// "sobe-e-desce" (velocidade integrada: o braço sobe e desce sem girar) — e vale o do
// tipo de movimento detectado. Cada rep tem duas meias-voltas; a rep conta na primeira.
// Diferença do celular: aqui a série começa e termina no botão, sem espera.
// Contra falso positivo (digitar, ajeitar a manga, apertar UP/DOWN): mínimos absolutos de
// movimento, só vale movimento em ritmo (2 reps seguidas) e o botão desfaz o tranco do dedo.
// Cópia fiel em tests/contadorRelogio.ts, testada com sinais simulados: mudou um, mude o outro.
class Contador {
    hidden const N = 75;          // janela de 3 s
    hidden const DT = 0.04;       // 25 Hz
    hidden const IGNORAR = 15;    // 0,6 s depois do botão (o próprio toque mexe o pulso)
    // filtros (constantes para 25 Hz)
    hidden const AL = 0.04 / (0.106 + 0.04);   // passa-baixa ~1,5 Hz (rep dura ≥ 0,8 s)
    hidden const AM = 0.04 / (3.0 + 0.04);     // média lenta (3 s)
    hidden const FUGA = 1.0 - 0.04 / 2.0;      // vazamento da velocidade (2 s)
    hidden const AREF = 0.04 / (0.5 + 0.04);   // referência de "parado"
    hidden const MIN_VEL = 0.25;     // m/s: abaixo disso não é repetição
    hidden const MIN_GIRO = 2.0;     // m/s²: ~12° de giro do pulso
    hidden const INTERVALO = 400;    // ms mínimos entre meias-voltas
    hidden const RITMO = 3200;       // ms: pausa maior que isso começa uma sequência nova
    hidden const SEQ_MIN = 4;        // meias-voltas seguidas (2 reps) para a sequência valer
    hidden const PAUSA_BOTAO = 1500; // ms sem contar depois de UP/DOWN
    hidden const ANULA_BOTAO = 700;  // rep contada até esse tempo antes do botão = dedo indo no botão

    var giro = false;
    var extra = 0;

    // vetores com tipo declarado: nascem uma vez só e são reaproveitados a cada série
    hidden var iniciado as Boolean = false;
    hidden var lp as Array<Float> = [0.0, 0.0, 0.0] as Array<Float>;
    hidden var media as Array<Float> = [0.0, 0.0, 0.0] as Array<Float>;
    hidden var vel as Array<Float> = [0.0, 0.0, 0.0] as Array<Float>;
    hidden var ref as Array<Float> = [0.0, 0.0, 0.0] as Array<Float>;
    hidden var bufA as Array<Float> = new [N * 3] as Array<Float>;
    hidden var bufV as Array<Float> = new [N * 3] as Array<Float>;
    hidden var bufM as Array<Float> = new [N] as Array<Float>;
    hidden var eixos as Array<Array<Float> > = [[0.0, 0.0, 1.0] as Array<Float>, [0.0, 0.0, 1.0] as Array<Float>] as Array<Array<Float> >;
    hidden var lados as Array<Number> = [0, 0] as Array<Number>;
    hidden var meias as Array<Number> = [0, 0] as Array<Number>;
    hidden var seq as Array<Number> = [0, 0] as Array<Number>;        // meias-voltas da sequência atual
    hidden var validas as Array<Number> = [0, 0] as Array<Number>;    // de sequências que valeram
    hidden var intervalo as Array<Number> = [0, 0] as Array<Number>;  // ms entre as duas últimas
    hidden var ultimas as Array<Number> = [-1000, -1000] as Array<Number>;
    hidden var meios as Array<Float> = [0.0, 0.0] as Array<Float>;
    hidden var lims as Array<Float> = [1.0e9, 1.0e9] as Array<Float>;
    hidden var cab = 0;
    hidden var cont = 0;
    hidden var n = 0;
    hidden var t = 0;
    hidden var decidido = false;
    hidden var travado = false;
    hidden var quietoDesde = 0;
    hidden var pausaAte = 0;
    hidden var ultimaRep = -10000;

    function initialize() {
        reiniciar();
    }

    function reiniciar() {
        iniciado = false;
        for (var i = 0; i < 3; i++) {
            vel[i] = 0.0;
        }
        for (var c = 0; c < 2; c++) {
            eixos[c][0] = 0.0; eixos[c][1] = 0.0; eixos[c][2] = 1.0;
            lados[c] = 0;
            meias[c] = 0;
            seq[c] = 0;
            validas[c] = 0;
            intervalo[c] = 0;
            ultimas[c] = -1000;
            meios[c] = 0.0;
            lims[c] = 1.0e9;  // não conta até a primeira análise da janela
        }
        cab = 0;
        cont = 0;
        n = 0;
        t = 0;
        decidido = false;
        travado = false;
        giro = false;
        extra = 0;
        quietoDesde = 0;
        pausaAte = 0;
        ultimaRep = -10000;
    }

    // Reps pelo sensor: só valem movimentos em ritmo; um movimento solto não conta
    hidden function base() {
        return decidido ? (validas[giro ? 1 : 0] + 1) / 2 : 0;
    }

    function reps() {
        var r = base() + extra;
        return r < 0 ? 0 : r;
    }

    function ajustar(d) {
        extra += d;
        var b = base();
        if (b + extra < 0) {
            extra = -b;
        }
    }

    // Voltando da pausa: o tranco de apertar START não pode virar rep (as reps feitas ficam)
    function ignorar() {
        pausaAte = t + PAUSA_BOTAO;
        lados[0] = 0;
        lados[1] = 0;
    }

    // UP/DOWN apertado: o dedo no botão mexe o pulso. Desfaz a rep que isso acabou de contar
    // e fica um tempo sem contar.
    function botao() {
        if (t - ultimaRep < ANULA_BOTAO && reps() > 0) {
            extra -= 1;
        }
        pausaAte = t + PAUSA_BOTAO;
        ultimaRep = -10000;
    }

    // Uma amostra em m/s². Devolve true quando a contagem sobe.
    function push(x, y, z) {
        t += 40;
        n += 1;
        if (!iniciado) {
            iniciado = true;
            lp[0] = x; lp[1] = y; lp[2] = z;
            media[0] = x; media[1] = y; media[2] = z;
            ref[0] = x; ref[1] = y; ref[2] = z;
        }
        // passa-baixa, média lenta, aceleração sem a média e velocidade (sem alocar nada)
        lp[0] += AL * (x - lp[0]);
        lp[1] += AL * (y - lp[1]);
        lp[2] += AL * (z - lp[2]);
        var k = cab * 3;
        for (var i = 0; i < 3; i++) {
            media[i] += AM * (lp[i] - media[i]);
            var a = lp[i] - media[i];
            vel[i] = (vel[i] + a * DT) * FUGA;
            bufA[k + i] = a;
            bufV[k + i] = vel[i];
        }
        bufM[cab] = Math.sqrt(lp[0] * lp[0] + lp[1] * lp[1] + lp[2] * lp[2]);
        cab = (cab + 1) % N;
        if (cont < N) {
            cont += 1;
        }

        // parado = o sinal suavizado não saiu de perto de onde assentou
        var dx = lp[0] - ref[0];
        var dy = lp[1] - ref[1];
        var dz = lp[2] - ref[2];
        if (dx * dx + dy * dy + dz * dz > 0.0625) { // 0,25²
            ref[0] = lp[0]; ref[1] = lp[1]; ref[2] = lp[2];
            quietoDesde = t;
        } else {
            for (var i = 0; i < 3; i++) {
                ref[i] += AREF * (lp[i] - ref[i]);
            }
        }

        if (n < IGNORAR) {
            return false;
        }
        if (n == IGNORAR) {
            media[0] = lp[0]; media[1] = lp[1]; media[2] = lp[2];
            vel[0] = 0.0; vel[1] = 0.0; vel[2] = 0.0;
            cont = 0;
            cab = 0;
            return false;
        }

        // depois do botão: o tranco passa, a velocidade zera e os lados recomeçam
        if (t < pausaAte) {
            if (t + 40 >= pausaAte) {
                vel[0] = 0.0; vel[1] = 0.0; vel[2] = 0.0;
                lados[0] = 0; lados[1] = 0;
            }
            return false;
        }

        var antes = reps();
        if (t - quietoDesde < 700) {
            meiaVolta(0);
            meiaVolta(1);
        }
        if (n % 5 == 0) {
            analisar();
            faixa(0);
            faixa(1);
        }
        var subiu = reps() > antes;
        if (subiu) {
            ultimaRep = t;
        }
        return subiu;
    }

    hidden function proj(buf as Array<Float>, k as Number, e as Array<Float>) as Float {
        return buf[k * 3] * e[0] + buf[k * 3 + 1] * e[1] + buf[k * 3 + 2] * e[2];
    }

    // Meio e limiar do canal pela janela de 3 s (a cada 5 amostras: a janela muda devagar,
    // e varrer 75 amostras × 2 canais a cada amostra gastaria bateria à toa)
    // canal 0 = velocidade (sobe-e-desce), canal 1 = aceleração (giro)
    hidden function faixa(c) {
        if (cont < 2) {
            return;
        }
        var buf = c == 1 ? bufA : bufV;
        var e = eixos[c];
        var lo = 1.0e9;
        var hi = -1.0e9;
        for (var k = 0; k < cont; k++) {
            var v = proj(buf, k, e);
            if (v < lo) { lo = v; }
            if (v > hi) { hi = v; }
        }
        meios[c] = c == 1 ? (hi + lo) / 2.0 : 0.0;
        var lim = 0.35 * (c == 1 ? (hi - lo) / 2.0 : (hi > -lo ? hi : -lo));
        var minimo = c == 1 ? MIN_GIRO : MIN_VEL;
        lims[c] = lim < minimo ? minimo : lim;
    }

    hidden function meiaVolta(c) {
        if (cont < 1) {
            return;
        }
        var p = proj(c == 1 ? bufA : bufV, (cab + N - 1) % N, eixos[c]) - meios[c];
        var lim = lims[c];
        var novo = p > lim ? 1 : (p < -lim ? -1 : 0);
        if (novo != 0 && novo != lados[c] && t - ultimas[c] > INTERVALO) {
            // pausa longa ou intervalo fora do ritmo (rep tem ida e volta parecidas;
            // digitar e gesticular não): começa uma sequência nova
            var dt = t - ultimas[c];
            var r = intervalo[c] > 0 ? dt.toFloat() / intervalo[c] : 1.0;
            seq[c] = (dt > RITMO || r < 0.4 || r > 2.5) ? 1 : seq[c] + 1;
            intervalo[c] = dt;
            if (seq[c] == SEQ_MIN) {
                validas[c] += SEQ_MIN;
            } else if (seq[c] > SEQ_MIN) {
                validas[c] += 1;
            }
            meias[c] += 1;
            lados[c] = novo;
            ultimas[c] = t;
        }
    }

    hidden function analisar() {
        if (cont < 15) {
            return;
        }
        var eA = principal(bufA, eixos[1]);
        var mm = 0.0;
        var m2 = 0.0;
        var pa = 0.0;
        for (var k = 0; k < cont; k++) {
            mm += bufM[k];
            m2 += bufM[k] * bufM[k];
            var v = proj(bufA, k, eA);
            pa += v * v;
        }
        var var_ = m2 / cont - (mm / cont) * (mm / cont);
        var dpMag = Math.sqrt(var_ > 0 ? var_ : 0.0);
        var dpA = Math.sqrt(pa / cont);
        if (dpA > 0.3 && !travado) {
            giro = dpMag < 0.4 * dpA;
            decidido = true;
        }
        // depois de ~2 reps o modo fica: senão a contagem pularia para o outro canal
        if (decidido && validas[giro ? 1 : 0] >= 4) {
            travado = true;
        }
        eixos[1] = alinhar(eA, eixos[1]);
        eixos[0] = alinhar(principal(bufV, eixos[0]), eixos[0]);
    }

    hidden function alinhar(e as Array<Float>, antes as Array<Float>) as Array<Float> {
        if (e[0] * antes[0] + e[1] * antes[1] + e[2] * antes[2] < 0) {
            return [-e[0], -e[1], -e[2]] as Array<Float>;
        }
        return e;
    }

    // Direção de maior variação (iteração de potência na covariância 3x3)
    hidden function principal(buf as Array<Float>, ini as Array<Float>) as Array<Float> {
        var c = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0] as Array<Float>;
        for (var k = 0; k < cont; k++) {
            var x = buf[k * 3];
            var y = buf[k * 3 + 1];
            var z = buf[k * 3 + 2];
            c[0] += x * x; c[1] += x * y; c[2] += x * z;
            c[3] += y * y; c[4] += y * z; c[5] += z * z;
        }
        var e = [ini[0], ini[1], ini[2]] as Array<Float>;
        for (var it = 0; it < 10; it++) {
            var n0 = c[0] * e[0] + c[1] * e[1] + c[2] * e[2];
            var n1 = c[1] * e[0] + c[3] * e[1] + c[4] * e[2];
            var n2 = c[2] * e[0] + c[4] * e[1] + c[5] * e[2];
            var m = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2);
            if (m < 1.0e-12) {
                return ini;
            }
            e = [n0 / m, n1 / m, n2 / m] as Array<Float>;
        }
        return e;
    }
}
