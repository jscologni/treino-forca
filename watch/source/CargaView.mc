import Toybox.Activity;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Sensor;
import Toybox.WatchUi;

// Tela única: tempo de treino em cima, FC grande no meio, calorias e, menorzinho,
// as reps da série (ou o descanso contando, que vira o destaque de baixo).
class CargaView extends WatchUi.View {
    hidden var treino;

    hidden const VOLT = 0xD7FF3A;
    hidden const FC = 0xFF5577;
    hidden const KCAL = 0xFFB547;
    hidden const CINZA = 0x9A9EA6;

    function initialize(t) {
        View.initialize();
        treino = t;
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        var w = dc.getWidth();
        var h = dc.getHeight();
        var cx = w / 2;
        var meio = Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER;
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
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

        // linha de cima: em que pé está
        dc.setColor(treino.estado == DESCANSO ? CINZA : VOLT, Graphics.COLOR_TRANSPARENT);
        var topo = treino.estado == PRONTO ? "START começa" : (treino.estado == SERIE ? "SÉRIE " + treino.serie : "DESCANSO");
        dc.drawText(cx, h * 0.12, Graphics.FONT_XTINY, topo, meio);

        // tempo de treino
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, h * 0.27, Graphics.FONT_NUMBER_MEDIUM, relogio(ms / 1000), meio);

        // frequência cardíaca (o número maior da tela)
        dc.setColor(FC, Graphics.COLOR_TRANSPARENT);
        var txt = bpm == null ? "--" : bpm.toString();
        dc.drawText(cx, h * 0.49, Graphics.FONT_NUMBER_HOT, txt, meio);
        // "bpm" logo à direita do número, acompanhando 2 ou 3 dígitos
        var dir = cx + dc.getTextWidthInPixels(txt, Graphics.FONT_NUMBER_HOT) / 2 + 4;
        dc.drawText(dir, h * 0.43, Graphics.FONT_XTINY, "bpm", Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);

        // calorias
        dc.setColor(KCAL, Graphics.COLOR_TRANSPARENT);
        dc.drawText(cx, h * 0.68, Graphics.FONT_SMALL, kcal + " kcal", meio);

        // reps (pequeno) ou descanso
        if (treino.estado == SERIE) {
            dc.setColor(VOLT, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, h * 0.83, Graphics.FONT_SMALL, treino.contador.reps() + " reps", meio);
        } else if (treino.estado == DESCANSO) {
            var f = treino.faltaDescanso();
            dc.setColor(f > 0 ? VOLT : FC, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, h * 0.80, Graphics.FONT_MEDIUM, f > 0 ? relogio(f) : "BORA!", meio);
            dc.setColor(CINZA, Graphics.COLOR_TRANSPARENT);
            dc.drawText(cx, h * 0.91, Graphics.FONT_XTINY, "última: " + treino.repsUltima + " reps", meio);
        }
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
