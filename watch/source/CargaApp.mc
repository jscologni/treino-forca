import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

// Botões do Forerunner 165:
//   START      começa o treino / termina a série / começa a próxima
//   UP / DOWN  +1 / −1 rep (na série atual ou na que acabou de terminar)
//   BACK       menu: continuar, descanso, pausar/retomar, salvar, descartar
//   (pausado: START retoma)
//   segurar UP menu (o mesmo)
// Toques e deslizes na tela são ignorados (suor e manga não mexem em nada).
class CargaApp extends Application.AppBase {
    hidden var treino;

    function initialize() {
        AppBase.initialize();
    }

    function onStart(state) {
        treino = new Treino();
    }

    function onStop(state) {
        if (treino != null) {
            treino.aoParar();
        }
    }

    function getInitialView() {
        return [new CargaView(treino), new CargaDelegate(treino)];
    }
}

class CargaDelegate extends WatchUi.BehaviorDelegate {
    hidden var treino;

    function initialize(t) {
        BehaviorDelegate.initialize();
        treino = t;
    }

    function onSelect() {
        treino.alternar();
        return true;
    }

    function onPreviousPage() {
        treino.ajustarReps(1);
        return true;
    }

    function onNextPage() {
        treino.ajustarReps(-1);
        return true;
    }

    function onMenu() {
        abrirMenu();
        return true;
    }

    function onBack() {
        if (treino.estado == PRONTO) {
            return false; // ainda não começou: sai do app
        }
        abrirMenu();
        return true;
    }

    function onTap(evt) {
        return true;
    }

    function onSwipe(evt) {
        return true;
    }

    hidden function abrirMenu() {
        var m = new WatchUi.Menu2({ :title => "Carga" });
        m.addItem(new WatchUi.MenuItem("Continuar", null, :continuar, null));
        m.addItem(new WatchUi.MenuItem("Descanso", treino.descansoSeg + " s", :descanso, null));
        if (treino.estado != PRONTO) {
            if (treino.pausado) {
                m.addItem(new WatchUi.MenuItem("Retomar", null, :retomar, null));
            } else {
                m.addItem(new WatchUi.MenuItem("Pausar", "para o tempo", :pausar, null));
            }
            m.addItem(new WatchUi.MenuItem("Salvar treino", treino.repsAgora() + " reps", :salvar, null));
            m.addItem(new WatchUi.MenuItem("Descartar", null, :descartar, null));
        }
        WatchUi.pushView(m, new MenuDelegate(treino), WatchUi.SLIDE_UP);
    }
}

class MenuDelegate extends WatchUi.Menu2InputDelegate {
    hidden var treino;

    function initialize(t) {
        Menu2InputDelegate.initialize();
        treino = t;
    }

    function onSelect(item) {
        var id = item.getId();
        if (id == :descanso) {
            treino.proximoDescanso();
            item.setSubLabel(treino.descansoSeg + " s");
            WatchUi.requestUpdate();
            return;
        }
        if (id == :descartar) {
            // troca o menu pela confirmação: um toque sem querer não apaga o treino
            WatchUi.switchToView(new WatchUi.Confirmation("Descartar treino?"),
                new ConfirmaDescarte(treino), WatchUi.SLIDE_LEFT);
            return;
        }
        WatchUi.popView(WatchUi.SLIDE_DOWN);
        if (id == :salvar) {
            treino.salvar();
        } else if (id == :pausar) {
            treino.pausar();
        } else if (id == :retomar) {
            treino.retomar();
        }
    }
}

class ConfirmaDescarte extends WatchUi.ConfirmationDelegate {
    hidden var treino;

    function initialize(t) {
        ConfirmationDelegate.initialize();
        treino = t;
    }

    function onResponse(r) {
        if (r == WatchUi.CONFIRM_YES) {
            treino.descartar();
        }
        return true;
    }
}
