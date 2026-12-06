// Sandtide Desktop Clock: a digital clock and date drawn on the wallpaper.
//
// The clock is a child of Main.layoutManager._backgroundGroup, the group that holds the
// wallpaper actors at the bottom of global.window_group: above the wallpaper, below every
// window. It is not reactive, so clicks (and the wallpaper's right-click menu) pass through.
// GNOME hides window_group in the overview; we also hide on 'showing' so it never peeks
// through the transition. Primary monitor only.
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

export default class DesktopClockExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._iface = new Gio.Settings({schema_id: 'org.gnome.desktop.interface'});
        // Ticks on the minute; handles suspend/resume and timezone changes (the top bar uses it too)
        this._wallClock = new GnomeDesktop.WallClock({time_only: true});

        this._box = new St.BoxLayout({
            vertical: true,
            reactive: false,
            can_focus: false,
            track_hover: false,
            style_class: 'sandtide-clock',
        });
        this._time = new St.Label({style_class: 'sandtide-clock-time'});
        this._date = new St.Label({style_class: 'sandtide-clock-date'});
        this._box.add_child(this._time);
        this._box.add_child(this._date);

        this._group = Main.layoutManager._backgroundGroup;
        this._group.add_child(this._box);

        this._signals = [];
        const on = (obj, signal, fn) => this._signals.push([obj, obj.connect(signal, fn)]);
        on(this._wallClock, 'notify::clock', () => this._updateText());
        on(this._iface, 'changed::clock-format', () => this._updateText());
        on(this._iface, 'changed::color-scheme', () => this._updateStyle());
        for (const key of ['show-card', 'show-date', 'position', 'scale'])
            on(this._settings, `changed::${key}`, () => this._updateStyle());
        // The wallpaper actors get recreated (mode switch, monitor change): stay on top of them
        on(this._group, 'child-added', () => this._raise());
        on(Main.layoutManager, 'monitors-changed', () => this._queuePlace());
        on(global.display, 'workareas-changed', () => this._queuePlace());
        on(St.ThemeContext.get_for_stage(global.stage), 'notify::scale-factor', () => this._queuePlace());
        on(this._box, 'notify::width', () => this._queuePlace());
        on(this._box, 'notify::height', () => this._queuePlace());
        on(Main.overview, 'showing', () => this._box.hide());
        on(Main.overview, 'hidden', () => this._box.show());

        this._updateStyle();
        this._updateText();
        if (Main.overview.visible)
            this._box.hide();
    }

    disable() {
        if (this._laterId) {
            global.compositor.get_laters().remove(this._laterId);
            this._laterId = 0;
        }
        for (const [obj, id] of this._signals)
            obj.disconnect(id);
        this._signals = null;
        this._box?.destroy();
        this._box = this._time = this._date = null;
        this._group = null;
        this._wallClock = null;
        this._iface = null;
        this._settings = null;
    }

    _updateText() {
        const now = GLib.DateTime.new_now_local();
        const h12 = this._iface.get_string('clock-format') === '12h';
        this._time.text = now.format(h12 ? '%-l:%M %p' : '%H:%M');
        this._date.text = now.format('%A, %-d %B');
    }

    _updateStyle() {
        const box = this._box;
        const dark = this._iface.get_string('color-scheme') === 'prefer-dark';
        const card = this._settings.get_boolean('show-card');
        const pos = this._settings.get_string('position');
        const scale = this._settings.get_double('scale');

        dark ? box.add_style_class_name('sandtide-dark') : box.remove_style_class_name('sandtide-dark');
        card ? box.add_style_class_name('sandtide-clock-card') : box.remove_style_class_name('sandtide-clock-card');
        this._date.visible = this._settings.get_boolean('show-date');
        box.set_style(`font-size: ${Math.round(BASE_PX * scale)}px;`);

        const side = pos.endsWith('left') ? 'left' : pos.endsWith('right') ? 'right' : null;
        const align = ALIGN[side] ?? Clutter.ActorAlign.CENTER;
        this._time.x_align = align;
        this._date.x_align = align;
        this._queuePlace();
    }

    _raise() {
        if (this._box && this._box.get_parent() === this._group)
            this._group.set_child_above_sibling(this._box, null);
    }

    // Position once per frame, after layout, so a size change never re-enters allocation.
    _queuePlace() {
        if (this._laterId)
            return;
        this._laterId = global.compositor.get_laters().add(Meta.LaterType.BEFORE_REDRAW, () => {
            this._laterId = 0;
            this._place();
            return GLib.SOURCE_REMOVE;
        });
    }

    _place() {
        const lm = Main.layoutManager;
        if (!this._box || lm.primaryIndex < 0 || !lm.primaryMonitor)
            return;
        this._raise();
        const area = lm.getWorkAreaForMonitor(lm.primaryIndex);
        const [, , natW, natH] = this._box.get_preferred_size();
        const factor = St.ThemeContext.get_for_stage(global.stage).scale_factor;
        const margin = Math.round(MARGIN_PX * this._settings.get_double('scale') * factor);
        const pos = this._settings.get_string('position');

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
        this._box.set_position(Math.round(x), Math.round(y));
    }
}
