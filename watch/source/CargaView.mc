import Toybox.Activity;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Sensor;
import Toybox.UserProfile;
import Toybox.WatchUi;

// Tela do relógio, no jeito dos apps esportivos da Garmin:
//   anel na borda (onde o START está / série ativa / descanso esvaziando),
//   pílula de status no topo, uma métrica grande no centro (FC na série, contagem no
//   descanso) e uma grade de 2 colunas embaixo. Tudo proporcional a w e h (390×390 no FR165).
class CargaView extends WatchUi.View {
    hidden var treino;

    // paleta: preto puro (AMOLED), uma superfície, uma divisória, branco, cinza de rótulo,
    // volt para o que é "ação" e rosa só para FC e alerta
    hidden const PRETO = 0x000000;
    hidden const SUPERFICIE = 0x1E2126;
    hidden const DIVISAO = 0x282C34;
    hidden const BRANCO = 0xFFFFFF;
    hidden const ROTULO = 0x8E939E;
    hidden const VOLT = 0xD7FF3A;
    hidden const FC = 0xFF5577;
    hidden const AMBAR = 0xFFB547; // pausa
    hidden const CLARO = 0xC9CDD4; // dica da pausa
    // cores das zonas de FC (1 cinza, 2 azul, 3 verde, 4 laranja, 5 rosa)
    hidden const Z1 = 0x9A9EA6;
    hidden const Z2 = 0x3B9EFF;
    hidden const Z3 = 0x3AD76A;
    hidden const Z4 = 0xFF9F43;

    // limites das zonas do usuário (mín. Z1, máx. Z1..Z5), como em Configurações do usuário
    hidden var zonas as Array<Number> = [95, 114, 133, 152, 171, 190] as Array<Number>;

    function initialize(t) {
        View.initialize();
        treino = t;
        var z = UserProfile.getHeartRateZones(UserProfile.HR_ZONE_SPORT_GENERIC);
        if (z != null && z.size() >= 6) {
            zonas = z;
        }
    }

    // cor da FC pela zona do usuário; sem leitura fica cinza
    hidden function corZonaFC(bpm) as Number {
        if (bpm == null || bpm <= zonas[1]) {
            return Z1;
        } else if (bpm <= zonas[2]) {
            return Z2;
        } else if (bpm <= zonas[3]) {
            return Z3;
        } else if (bpm <= zonas[4]) {
            return Z4;
        }
        return FC;
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }
        var w = dc.getWidth();
        var h = dc.getHeight();
        dc.setColor(PRETO, PRETO);
        dc.clear();

        var info = Activity.getActivityInfo();
        var ms = (info != null && info.timerTime != null) ? info.timerTime : 0;
        var kcal = (info != null && info.calories != null) ? info.calories : 0;
        var bpm = (info != null) ? info.currentHeartRate : null;
        if (bpm == null) {
            // antes do START a atividade ainda não existe: lê direto do sensor
            var s = Sensor.getInfo();
            bpm = (s != null) ? s.heartRate : null;
        }
        var fcTxt = bpm == null ? "--" : bpm.toString();
        var cor = corZonaFC(bpm);

        if (treino.estado == PRONTO) {
            telaPronto(dc, w, h, fcTxt, cor);
        } else if (treino.estado == SERIE) {
            telaSerie(dc, w, h, ms, kcal, fcTxt, cor);
        } else {
            telaDescanso(dc, w, h, ms, kcal, fcTxt, cor);
        }
    }

    // ---------- telas ----------

    hidden function telaPronto(dc, w, h, fcTxt, cor) {
        var cx = w / 2;
        // trilha discreta + arco curto apontando para o botão START (2 horas)
        aro(dc, w, h, SUPERFICIE, 4);
        arco(dc, w, h, VOLT, 6, Graphics.ARC_COUNTER_CLOCKWISE, 15, 45);

        texto(dc, cx, h * 0.22, Graphics.FONT_MEDIUM, "CARGA", VOLT);

        // FC ao vivo numa pílula escura: coração + número + bpm, centralizados juntos
        var fNum = Graphics.FONT_NUMBER_MEDIUM;
        var fRot = Graphics.FONT_XTINY;
        var r = raioCoracao(h);
        var vao = (w * 0.02).toNumber();
        var numW = dc.getTextWidthInPixels(fcTxt, fNum);
        var bpmW = dc.getTextWidthInPixels("bpm", fRot);
        var total = 4 * r + vao + numW + vao + bpmW;
        var y = h * 0.45;
        var ph = (dc.getFontHeight(fNum) * 0.8).toNumber();
        var pw = total + ph;
        dc.setColor(SUPERFICIE, SUPERFICIE);
        dc.fillRoundedRectangle(cx - pw / 2, y - ph / 2, pw, ph, ph / 2);
        var x = cx - total / 2;
        coracao(dc, x + 2 * r, y, r, cor);
        x += 4 * r + vao;
        dc.setColor(BRANCO, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x, y, fNum, fcTxt, Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);
        x += numW + vao;
        dc.setColor(ROTULO, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x, y + ph * 0.12, fRot, "bpm", Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);

        texto(dc, cx, h * 0.67, Graphics.FONT_SMALL, "Aperte START", BRANCO);
        texto(dc, cx, h * 0.82, Graphics.FONT_XTINY, "Descanso: " + treino.descansoSeg + "s", ROTULO);
    }

    hidden function telaSerie(dc, w, h, ms, kcal, fcTxt, cor) {
        var cx = w / 2;
        var pausa = treino.pausado;
        aro(dc, w, h, pausa ? AMBAR : VOLT, 4); // aro contínuo = série ativa (âmbar = pausada)

        if (pausa) {
            pilula(dc, cx, h * 0.15, "PAUSADO", AMBAR, PRETO);
        } else {
            pilula(dc, cx, h * 0.15, "SÉRIE " + treino.serie, VOLT, PRETO);
        }
        texto(dc, cx, h * 0.24, Graphics.FONT_XTINY, relogio(ms / 1000), ROTULO);

        // métrica herói: FC, com coração à esquerda e "bpm" à direita do número
        var fNum = Graphics.FONT_NUMBER_HOT;
        var y = h * 0.43;
        var numW = dc.getTextWidthInPixels(fcTxt, fNum);
        var vao = (w * 0.025).toNumber();
        var r = raioCoracao(h);
        texto(dc, cx, y, fNum, fcTxt, cor); // número na cor da zona ("--" fica cinza)
        coracao(dc, cx - numW / 2 - vao - 2 * r, y, r, cor);
        dc.setColor(ROTULO, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx + numW / 2 + vao, y + dc.getFontHeight(fNum) * 0.18, Graphics.FONT_XTINY, "bpm",
            Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);

        grade(dc, w, h);
        var col = w * 0.19;
        texto(dc, cx - col, h * 0.64, Graphics.FONT_XTINY, "REPS", ROTULO);
        texto(dc, cx - col, h * 0.73, Graphics.FONT_MEDIUM, treino.contador.reps().toString(), VOLT);
        texto(dc, cx + col, h * 0.64, Graphics.FONT_XTINY, "KCAL", ROTULO);
        texto(dc, cx + col, h * 0.73, Graphics.FONT_MEDIUM, kcal.toString(), BRANCO);

        if (pausa) {
            texto(dc, cx, h * 0.88, Graphics.FONT_XTINY, "START retoma", CLARO);
        } else {
            texto(dc, cx, h * 0.88, Graphics.FONT_XTINY, "total: " + treino.repsAgora() + " reps", ROTULO);
        }
    }

    hidden function telaDescanso(dc, w, h, ms, kcal, fcTxt, cor) {
        var cx = w / 2;
        var falta = treino.faltaDescanso();
        var pausa = treino.pausado;
        var acabou = falta <= 0 && !pausa;
        var tinta = pausa ? AMBAR : VOLT;

        // anel: trilha + progresso que esvazia no sentido horário a partir das 12h
        aro(dc, w, h, SUPERFICIE, 8);
        var p = treino.progressoDescanso();
        if (acabou) {
            aro(dc, w, h, FC, 8);
        } else if (p >= 0.997) {
            aro(dc, w, h, tinta, 8);
        } else if (p > 0.003) {
            var fim = ((90 - p * 360).toNumber() + 720) % 360;
            arco(dc, w, h, tinta, 8, Graphics.ARC_CLOCKWISE, 90, fim);
        } else if (pausa) {
            aro(dc, w, h, AMBAR, 8);
        }

        if (pausa) {
            pilula(dc, cx, h * 0.15, "PAUSADO", AMBAR, PRETO);
        } else if (acabou) {
            pilula(dc, cx, h * 0.15, "BORA!", FC, PRETO);
        } else {
            pilula(dc, cx, h * 0.15, "DESCANSO", SUPERFICIE, VOLT);
        }
        texto(dc, cx, h * 0.24, Graphics.FONT_XTINY, relogio(ms / 1000), ROTULO);

        // métrica herói: contagem regressiva
        texto(dc, cx, h * 0.43, Graphics.FONT_NUMBER_HOT, relogio(falta), acabou ? FC : tinta);

        grade(dc, w, h);
        var col = w * 0.19;
        texto(dc, cx - col, h * 0.64, Graphics.FONT_XTINY, "FC", ROTULO);
        // valor da FC com o coraçãozinho na frente, o par centralizado na coluna
        var fVal = Graphics.FONT_MEDIUM;
        var r = (raioCoracao(h) * 0.75).toNumber();
        var vao = (w * 0.015).toNumber();
        var vw = dc.getTextWidthInPixels(fcTxt, fVal);
        var x = cx - col - (4 * r + vao + vw) / 2;
        coracao(dc, x + 2 * r, h * 0.73, r, cor);
        dc.setColor(BRANCO, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x + 4 * r + vao, h * 0.73, fVal, fcTxt, Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);
        texto(dc, cx + col, h * 0.64, Graphics.FONT_XTINY, "KCAL", ROTULO);
        texto(dc, cx + col, h * 0.73, fVal, kcal.toString(), BRANCO);

        if (pausa) {
            texto(dc, cx, h * 0.88, Graphics.FONT_XTINY, "START retoma", CLARO);
        } else {
            texto(dc, cx, h * 0.88, Graphics.FONT_XTINY, "última: " + treino.repsUltima + " reps", ROTULO);
        }
    }

    // ---------- peças ----------

    // divisória horizontal + linha vertical entre as duas colunas
    hidden function grade(dc, w, h) {
        dc.setColor(DIVISAO, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(2);
        dc.drawLine(w * 0.14, h * 0.58, w * 0.86, h * 0.58);
        dc.drawLine(w / 2, h * 0.615, w / 2, h * 0.78);
        dc.setPenWidth(1);
    }

    // aro inteiro na borda
    hidden function aro(dc, w, h, cor, pena) {
        dc.setColor(cor, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(pena);
        dc.drawCircle(w / 2, h / 2, w / 2 - pena / 2 - 1);
        dc.setPenWidth(1);
    }

    // arco na borda (graus: 0 = 3h, 90 = 12h)
    hidden function arco(dc, w, h, cor, pena, sentido, ini, fim) {
        dc.setColor(cor, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(pena);
        dc.drawArc(w / 2, h / 2, w / 2 - pena / 2 - 1, sentido, ini, fim);
        dc.setPenWidth(1);
    }

    hidden function pilula(dc, cx, cy, txt, fundo, cor) {
        var f = Graphics.FONT_XTINY;
        var fh = dc.getFontHeight(f);
        var pw = dc.getTextWidthInPixels(txt, f) + (fh * 1.2).toNumber();
        var ph = fh;
        dc.setColor(fundo, fundo);
        dc.fillRoundedRectangle(cx - pw / 2, cy - ph / 2, pw, ph, ph / 2);
        texto(dc, cx, cy, f, txt, cor);
    }

    // coração de primitivas: dois círculos + triângulo; (x, y) = centro, largura 4r
    hidden function coracao(dc, x, y, r, cor) {
        x = x.toNumber();
        y = y.toNumber();
        dc.setColor(cor, cor);
        dc.fillCircle(x - r, y - r / 2, r);
        dc.fillCircle(x + r, y - r / 2, r);
        dc.fillPolygon([[x - 2 * r, y - r / 2], [x + 2 * r, y - r / 2], [x, y + (r * 3) / 2 + 1]] as Array<Graphics.Point2D>);
    }

    hidden function raioCoracao(h) {
        return (h * 0.022).toNumber();
    }

    hidden function texto(dc, x, y, fonte, txt, cor) {
        dc.setColor(cor, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x, y, fonte, txt, Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER);
    }

    hidden function relogio(seg) {
        var h = seg / 3600;
        var m = (seg % 3600) / 60;
        var s = seg % 60;
        if (h > 0) {
            return h + ":" + m.format("%02d") + ":" + s.format("%02d");
        }
        return m + ":" + s.format("%02d");
    }
}
