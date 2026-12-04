import Toybox.Activity;
import Toybox.ActivityRecording;
import Toybox.Attention;
import Toybox.FitContributor;
import Toybox.Lang;
import Toybox.Sensor;
import Toybox.System;
import Toybox.Timer;
import Toybox.WatchUi;

enum Estado {
    PRONTO,
    SERIE,
    DESCANSO
}

// O treino no relógio: grava uma atividade "Musculação" de verdade (tempo, FC e calorias
// calculadas pela Garmin, com Body Battery e carga de treino), cada série vira uma volta
// com o número de reps num campo extra, e o descanso avisa vibrando.
class Treino {
    var estado = PRONTO;
    var serie = 0;
    var repsUltima = 0;
    var repsTotal = 0;
    var descansoSeg = 90;
    var descansoFim = 0;
    var contador;

    hidden var sessao;
    hidden var campoReps;
    hidden var campoTotal;
    hidden var tique;
    hidden var avisou = false;
    hidden var DESCANSOS;

    function initialize() {
        DESCANSOS = [60, 90, 120, 150, 180];
        contador = new Contador();
        Sensor.setEnabledSensors([Sensor.SENSOR_HEARTRATE]);
        sessao = ActivityRecording.createSession({
            :name => "Musculação",
            :sport => Activity.SPORT_TRAINING,
            :subSport => Activity.SUB_SPORT_STRENGTH_TRAINING
        });
        campoReps = sessao.createField("reps", 0, FitContributor.DATA_TYPE_UINT16,
            { :mesgType => FitContributor.MESG_TYPE_LAP, :units => "reps" });
        campoTotal = sessao.createField("reps_total", 1, FitContributor.DATA_TYPE_UINT16,
            { :mesgType => FitContributor.MESG_TYPE_SESSION, :units => "reps" });
        tique = new Timer.Timer();
        tique.start(method(:aCadaSegundo), 1000, true);
    }

    // Botão START: começa o treino / termina a série / começa a próxima série
    function alternar() {
        if (estado == PRONTO) {
            sessao.start();
            Sensor.registerSensorDataListener(method(:aoSensor),
                { :period => 1, :accelerometer => { :enabled => true, :sampleRate => 25 } });
            comecarSerie();
        } else if (estado == SERIE) {
            fecharSerie();
            estado = DESCANSO;
            descansoFim = System.getTimer() + descansoSeg * 1000;
            avisou = false;
            vibrar(1);
        } else {
            fecharVolta();
            comecarSerie();
        }
        WatchUi.requestUpdate();
    }

    hidden function comecarSerie() {
        serie += 1;
        contador.reiniciar();
        estado = SERIE;
        vibrar(1);
    }

    hidden function fecharSerie() {
        repsUltima = contador.reps();
        repsTotal += repsUltima;
    }

    // Uma volta = série + o descanso dela. Fecha só no próximo START (ou ao salvar),
    // para que a correção feita no descanso (UP/DOWN) entre na volta certa.
    hidden function fecharVolta() {
        campoReps.setData(repsUltima);
        sessao.addLap();
    }

    // UP/DOWN: corrige as reps (na série atual ou na que acabou de terminar)
    function ajustarReps(d) {
        if (estado == SERIE) {
            contador.ajustar(d);
        } else if (estado == DESCANSO) {
            var novo = repsUltima + d;
            if (novo < 0) {
                novo = 0;
            }
            repsTotal += novo - repsUltima;
            repsUltima = novo;
        }
        WatchUi.requestUpdate();
    }

    function proximoDescanso() {
        var i = DESCANSOS.indexOf(descansoSeg);
        descansoSeg = DESCANSOS[(i + 1) % DESCANSOS.size()];
        if (estado == DESCANSO) {
            descansoFim = System.getTimer() + descansoSeg * 1000;
            avisou = false;
        }
    }

    function faltaDescanso() {
        var f = (descansoFim - System.getTimer()) / 1000;
        return f > 0 ? f : 0;
    }

    function aoSensor(d as Sensor.SensorData) as Void {
        if (estado != SERIE || d.accelerometerData == null) {
            return;
        }
        var ac = d.accelerometerData;
        var mudou = false;
        for (var i = 0; i < ac.x.size(); i++) {
            // milli-g -> m/s²
            if (contador.push(ac.x[i] * 0.00981, ac.y[i] * 0.00981, ac.z[i] * 0.00981)) {
                mudou = true;
            }
        }
        if (mudou) {
            WatchUi.requestUpdate();
        }
    }

    function aCadaSegundo() as Void {
        if (estado == DESCANSO && !avisou && faltaDescanso() <= 0) {
            avisou = true;
            vibrar(3);
        }
        WatchUi.requestUpdate();
    }

    function salvar() {
        if (estado == SERIE) {
            fecharSerie();
        }
        campoReps.setData(repsUltima); // a última volta fecha no save()
        campoTotal.setData(repsTotal);
        encerrar();
        sessao.save();
        System.exit();
    }

    function descartar() {
        encerrar();
        sessao.discard();
        System.exit();
    }

    hidden function encerrar() {
        tique.stop();
        Sensor.unregisterSensorDataListener();
        if (sessao.isRecording()) {
            sessao.stop();
        }
    }

    hidden function vibrar(vezes) {
        if (!(Attention has :vibrate)) {
            return;
        }
        var p = [];
        for (var i = 0; i < vezes; i++) {
            p.add(new Attention.VibeProfile(100, 300));
            p.add(new Attention.VibeProfile(0, 150));
        }
        Attention.vibrate(p);
    }
}
