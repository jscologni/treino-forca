import Toybox.Lang;
import Toybox.Math;

// Contador de repetições pelo acelerômetro do relógio (25 Hz).
// É a mesma lógica de src/lib/contador.ts (testada lá com sinais simulados):
// dois canais rodam juntos — "giro" (a direção da gravidade muda: o braço gira) e
// "sobe-e-desce" (velocidade integrada: o braço sobe e desce sem girar) — e vale o do
// tipo de movimento detectado. Cada rep tem duas meias-voltas; a rep conta na primeira.
// Diferença do celular: aqui a série começa e termina no botão, sem espera.
class Contador {
    hidden const N = 75;          // janela de 3 s
    hidden const DT = 0.04;       // 25 Hz
    hidden const IGNORAR = 15;    // 0,6 s depois do botão (o próprio toque mexe o pulso)

    var giro = false;
    var extra = 0;

    hidden var limiarMin = 0.08;  // m/s de velocidade
    hidden var lp;
    hidden var media;
    hidden var vel;
    hidden var bufA;
    hidden var bufV;
    hidden var bufM;
    hidden var cab;
    hidden var cont;
    hidden var n;
    hidden var t;
    hidden var eixos;
    hidden var lados;
    hidden var meias;
    hidden var ultimas;
    hidden var decidido;
    hidden var ref;
    hidden var quietoDesde;

    function initialize() {
        reiniciar();
    }

    function reiniciar() {
        lp = null;
        media = [0.0, 0.0, 0.0];
        vel = [0.0, 0.0, 0.0];
        bufA = new [N * 3];
        bufV = new [N * 3];
        bufM = new [N];
        cab = 0;
        cont = 0;
        n = 0;
        t = 0;
        eixos = [[0.0, 0.0, 1.0], [0.0, 0.0, 1.0]];
        lados = [0, 0];
        meias = [0, 0];
        ultimas = [-1000, -1000];
        decidido = false;
        giro = false;
        extra = 0;
        ref = null;
        quietoDesde = 0;
    }

    function reps() {
        var m = meias[giro ? 1 : 0];
        var r = (decidido ? (m + 1) / 2 : 0) + extra;
        return r < 0 ? 0 : r;
    }

    function ajustar(d) {
        extra += d;
        var base = decidido ? (meias[giro ? 1 : 0] + 1) / 2 : 0;
        if (base + extra < 0) {
            extra = -base;
        }
    }

    // Uma amostra em m/s². Devolve true quando a contagem sobe.
    function push(x, y, z) {
        t += 40;
        n += 1;
        var raw = [x, y, z];
        if (lp == null) {
            lp = [x, y, z];
            media = [x, y, z];
        }
        var al = DT / (0.053 + DT);
        var am = DT / (3.0 + DT);
        var fuga = 1.0 - DT / 2.0;
        var a = [0.0, 0.0, 0.0];
        for (var i = 0; i < 3; i++) {
            lp[i] += al * (raw[i] - lp[i]);
            media[i] += am * (lp[i] - media[i]);
            a[i] = lp[i] - media[i];
            vel[i] = (vel[i] + a[i] * DT) * fuga;
        }
        for (var i = 0; i < 3; i++) {
            bufA[cab * 3 + i] = a[i];
            bufV[cab * 3 + i] = vel[i];
        }
        bufM[cab] = Math.sqrt(lp[0] * lp[0] + lp[1] * lp[1] + lp[2] * lp[2]);
        cab = (cab + 1) % N;
        if (cont < N) {
            cont += 1;
        }

        // parado = o sinal suavizado não saiu de perto de onde assentou
        if (ref == null || dist(lp, ref) > 0.25) {
            ref = [lp[0], lp[1], lp[2]];
            quietoDesde = t;
        } else {
            for (var i = 0; i < 3; i++) {
                ref[i] += (DT / (0.5 + DT)) * (lp[i] - ref[i]);
            }
        }

        if (n < IGNORAR) {
            return false;
        }
        if (n == IGNORAR) {
            media = [lp[0], lp[1], lp[2]];
            vel = [0.0, 0.0, 0.0];
            cont = 0;
            cab = 0;
            return false;
        }

        var antes = reps();
        if (t - quietoDesde < 700) {
            meiaVolta(0);
            meiaVolta(1);
        }
        if (n % 5 == 0) {
            analisar();
        }
        return reps() > antes;
    }

    hidden function dist(p, q) {
        var dx = p[0] - q[0];
        var dy = p[1] - q[1];
        var dz = p[2] - q[2];
        return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }

    hidden function proj(buf, k, e) {
        return buf[k * 3] * e[0] + buf[k * 3 + 1] * e[1] + buf[k * 3 + 2] * e[2];
    }

    // canal 0 = velocidade (sobe-e-desce), canal 1 = aceleração (giro)
    hidden function meiaVolta(c) {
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
        var meio = c == 1 ? (hi + lo) / 2.0 : 0.0;
        var faixa = c == 1 ? (hi - lo) / 2.0 : (hi > -lo ? hi : -lo);
        var lim = 0.35 * faixa;
        var minimo = c == 1 ? 0.5 : limiarMin;
        if (lim < minimo) {
            lim = minimo;
        }
        var p = proj(buf, (cab + N - 1) % N, e) - meio;
        var novo = p > lim ? 1 : (p < -lim ? -1 : 0);
        if (novo != 0 && novo != lados[c] && t - ultimas[c] > 300) {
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
        if (dpA > 0.3) {
            giro = dpMag < 0.4 * dpA;
            decidido = true;
        }
        eixos[1] = alinhar(eA, eixos[1]);
        eixos[0] = alinhar(principal(bufV, eixos[0]), eixos[0]);
    }

    hidden function alinhar(e, antes) {
        if (e[0] * antes[0] + e[1] * antes[1] + e[2] * antes[2] < 0) {
            return [-e[0], -e[1], -e[2]];
        }
        return e;
    }

    // Direção de maior variação (iteração de potência na covariância 3x3)
    hidden function principal(buf, ini) {
        var c = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
        for (var k = 0; k < cont; k++) {
            var x = buf[k * 3];
            var y = buf[k * 3 + 1];
            var z = buf[k * 3 + 2];
            c[0] += x * x; c[1] += x * y; c[2] += x * z;
            c[3] += y * y; c[4] += y * z; c[5] += z * z;
        }
        var e = [ini[0], ini[1], ini[2]];
        for (var it = 0; it < 10; it++) {
            var n0 = c[0] * e[0] + c[1] * e[1] + c[2] * e[2];
            var n1 = c[1] * e[0] + c[3] * e[1] + c[4] * e[2];
            var n2 = c[2] * e[0] + c[4] * e[1] + c[5] * e[2];
            var m = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2);
            if (m < 1.0e-12) {
                return ini;
            }
            e = [n0 / m, n1 / m, n2 / m];
        }
        return e;
    }
}
