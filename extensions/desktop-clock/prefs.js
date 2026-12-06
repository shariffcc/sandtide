// Preferences: card on/off, date on/off, position, size.
import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences, gettext as _} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const POSITIONS = [
    ['center', _('Center')],
    ['top-left', _('Top left')],
    ['top-right', _('Top right')],
    ['bottom-left', _('Bottom left')],
    ['bottom-right', _('Bottom right')],
];

export default class DesktopClockPrefs extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({
            title: _('Desktop clock'),
            description: _('Shown on the primary monitor. 12h/24h follows Settings > Date & Time.'),
        });
        page.add(group);

        const switchRow = (key, title) => {
            const row = new Adw.SwitchRow({title});
            settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
            group.add(row);
        };
        switchRow('show-card', _('Card behind the clock'));
        switchRow('show-date', _('Show the date'));
        switchRow('show-year', _('Show the year'));
        switchRow('show-seconds', _('Show seconds'));

        const posRow = new Adw.ComboRow({
            title: _('Position'),
            model: Gtk.StringList.new(POSITIONS.map(([, label]) => label)),
        });
        const syncPos = () => {
            const i = POSITIONS.findIndex(([id]) => id === settings.get_string('position'));
            posRow.selected = Math.max(0, i);
        };
        syncPos();
        posRow.connect('notify::selected', () =>
            settings.set_string('position', POSITIONS[posRow.selected][0]));
        settings.connect('changed::position', syncPos);
        group.add(posRow);

        const scaleRow = new Adw.SpinRow({
            title: _('Size'),
            subtitle: _('1.0 = 96 px tall time'),
            digits: 2,
            adjustment: new Gtk.Adjustment({lower: 0.3, upper: 3.0, step_increment: 0.05, page_increment: 0.25}),
        });
        settings.bind('scale', scaleRow, 'value', Gio.SettingsBindFlags.DEFAULT);
        group.add(scaleRow);

        window.add(page);
    }
}
