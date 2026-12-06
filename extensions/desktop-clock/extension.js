// Sandtide Desktop Clock: a digital clock and the date drawn on the wallpaper of every monitor.
//
// Each clock is a child of Main.layoutManager._backgroundGroup, the group that holds the
// wallpaper actors at the bottom of global.window_group: above the wallpaper, below every
// window. It is not reactive, so clicks (and the wallpaper's right-click menu) pass through.
// GNOME hides window_group in the overview; we also hide on 'showing' so it never peeks
// through the transition.
//
// Colors live in stylesheet.css (generated from the theme tokens by scripts/gen-clock.mjs);
// this file only sets the font size (scale) and the light/dark/card/alignment classes.

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GnomeDesktop from 'gi://GnomeDesktop';
import Meta from 'gi://Meta';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const BASE_PX = 96; // time height at scale 1.0, must match BASE in scripts/gen-clock.mjs
const MARGIN_PX = 48; // distance from the work-area edge for corner positions, at scale 1.0
const ALIGN = {left: Clutter.ActorAlign.START, right: Clutter.ActorAlign.END};

// One clock on one monitor
class MonitorClock {
    constructor(index, onResize) {
        this.index = index;
        this.box = new St.BoxLayout({
            vertical: true,
            reactive: false,
            can_focus: false,
            track_hover: false,
            style_class: 'sandtide-clock',
        });
        this.time = new St.Label({style_class: 'sandtide-clock-time'});
        this.date = new St.Label({style_class: 'sandtide-clock-date'});
        this.box.add_child(this.time);
        this.box.add_child(this.date);
        // handlers on our own actor go away with it
        this.box.connect('notify::width', onResize);
        this.box.connect('notify::height', onResize);
    }

    destroy() {
        this.box.destroy();
    }
}

export default class DesktopClockExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._iface = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        // Ticks on the minute; handles suspend/resume and timezone changes (the top bar uses it too)
        this._wallClock = new GnomeDesktop.WallClock({time_only: true});
        this._group = Main.layoutManager._backgroundGroup;
        this._clocks = [];
        this._tickId = 0;
        this._laterId = 0;

        this._signals = [];
        const on = (obj, signal, fn) => this._signals.push([obj, obj.connect(signal, fn)]);
        on(this._wallClock, 'notify::clock', () => this._updateText());
        on(this._iface, 'changed::clock-format', () => this._updateText());
        on(this._iface, 'changed::color-scheme', () => this._updateStyle());
        for (const key of ['show-card', 'show-date', 'show-year', 'position', 'scale'])
            on(this._settings, `changed::${key}`, () => this._updateStyle());
        on(this._settings, 'changed::show-seconds', () => this._restartTicker());
        // The wallpaper actors get recreated (mode switch, monitor change): stay on top of them
        on(this._group, 'child-added', () => this._raise());
        on(Main.layoutManager, 'monitors-changed', () => this._rebuild());
        on(global.display, 'workareas-changed', () => this._queuePlace());
        on(St.ThemeContext.get_for_stage(global.stage), 'notify::scale-factor', () => this._queuePlace());
        on(Main.overview, 'showing', () => this._setVisible(false));
        on(Main.overview, 'hidden', () => this._setVisible(true));

        this._rebuild();
        this._restartTicker();
    }

    disable() {
        if (this._laterId)
            global.compositor.get_laters().remove(this._laterId);
        if (this._tickId)
            GLib.source_remove(this._tickId);
        this._laterId = this._tickId = 0;
        for (const [obj, id] of this._signals)
            obj.disconnect(id);
        this._signals = null;
        for (const c of this._clocks)
            c.destroy();
        this._clocks = null;
        this._group = null;
        this._wallClock = null;
        this._iface = null;
        this._settings = null;
    }

    // One clock per monitor; rebuilt when monitors come and go
    _rebuild() {
        for (const c of this._clocks)
            c.destroy();
        this._clocks = Main.layoutManager.monitors.map((_m, i) => {
            const c = new MonitorClock(i, () => this._queuePlace());
            this._group.add_child(c.box);
            return c;
        });
        this._updateStyle();
        this._updateText();
        this._setVisible(!Main.overview.visible);
    }

    _setVisible(visible) {
        for (const c of this._clocks)
            c.box.visible = visible;
    }

    // With seconds on, tick just after each second starts; otherwise the WallClock's minute tick is enough
    _restartTicker() {
        if (this._tickId) {
            GLib.source_remove(this._tickId);
            this._tickId = 0;
        }
        this._updateText();
        if (!this._settings.get_boolean('show-seconds'))
            return;
        const arm = () => {
            const ms = 1000 - Math.floor(GLib.get_real_time() / 1000) % 1000 + 5;
            this._tickId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, ms, () => {
                this._updateText();
                arm();
                return GLib.SOURCE_REMOVE;
            });
        };
        arm();
    }

    _updateText() {
        const now = GLib.DateTime.new_now_local();
        const h12 = this._iface.get_string('clock-format') === '12h';
        const sec = this._settings.get_boolean('show-seconds');
        const time = now.format(h12 ? (sec ? '%-l:%M:%S %p' : '%-l:%M %p') : (sec ? '%H:%M:%S' : '%H:%M'));
        const date = now.format(this._settings.get_boolean('show-year') ? '%A, %-d %B %Y' : '%A, %-d %B');
        for (const c of this._clocks) {
            c.time.text = time;
            c.date.text = date;
        }
    }

    _updateStyle() {
        const dark = this._iface.get_string('color-scheme') === 'prefer-dark';
        const card = this._settings.get_boolean('show-card');
        const pos = this._settings.get_string('position');
        const scale = this._settings.get_double('scale');
        const side = pos.endsWith('left') ? 'left' : pos.endsWith('right') ? 'right' : null;
        const align = ALIGN[side] ?? Clutter.ActorAlign.CENTER;

        for (const c of this._clocks) {
            const box = c.box;
            dark ? box.add_style_class_name('sandtide-dark') : box.remove_style_class_name('sandtide-dark');
            card ? box.add_style_class_name('sandtide-clock-card') : box.remove_style_class_name('sandtide-clock-card');
            c.date.visible = this._settings.get_boolean('show-date');
            box.set_style(`font-size: ${Math.round(BASE_PX * scale)}px;`);
            c.time.x_align = c.date.x_align = align;
        }
        this._updateText();
        this._queuePlace();
    }

    _raise() {
        for (const c of this._clocks ?? []) {
            if (c.box.get_parent() === this._group)
                this._group.set_child_above_sibling(c.box, null);
        }
    }

    // Position once per frame, after layout, so a size change never re-enters allocation.
    _queuePlace() {
        if (this._laterId || !this._clocks)
            return;
        this._laterId = global.compositor.get_laters().add(Meta.LaterType.BEFORE_REDRAW, () => {
            this._laterId = 0;
            this._place();
            return GLib.SOURCE_REMOVE;
        });
    }

    _place() {
        const lm = Main.layoutManager;
        if (!this._clocks)
            return;
        this._raise();
        const factor = St.ThemeContext.get_for_stage(global.stage).scale_factor;
        const margin = Math.round(MARGIN_PX * this._settings.get_double('scale') * factor);
        const pos = this._settings.get_string('position');
        for (const c of this._clocks) {
            if (c.index >= lm.monitors.length)
                continue;
            const area = lm.getWorkAreaForMonitor(c.index);
            const [, , natW, natH] = c.box.get_preferred_size();
            let x = area.x + (area.width - natW) / 2;
            let y = area.y + (area.height - natH) / 2;
            if (pos.endsWith('left'))
                x = area.x + margin;
            else if (pos.endsWith('right'))
                x = area.x + area.width - natW - margin;
            if (pos.startsWith('top'))
                y = area.y + margin;
            else if (pos.startsWith('bottom'))
                y = area.y + area.height - natH - margin;
            c.box.set_position(Math.round(x), Math.round(y));
        }
    }
}
