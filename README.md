# Vivaldi UI Kit

Настройки вертикальных вкладок и CSS для Vivaldi на Windows. Селекторы сверены с Vivaldi 8.3.4191.57.

## Что входит

| Файл | Действие |
| --- | --- |
| [10-address-width.css](UI-mods/10-address-width.css) | Удерживает адресное поле в ширине левой колонки при фокусе |
| [20-hide-startpage-gear.css](UI-mods/20-hide-startpage-gear.css) | Убирает шестерёнку со стартовой страницы |
| [30-pinned-tiles.css](UI-mods/30-pinned-tiles.css) | Добавляет скруглённые плитки закреплённым вкладкам |
| [40-hide-titlebar-label.css](UI-mods/40-hide-titlebar-label.css) | Скрывает кнопку меню и заголовок слева сверху |
| [50-search-position.css](UI-mods/50-search-position.css) | Опускает поиск на штатной стартовой странице |
| [60-panels.css](UI-mods/60-panels.css) | Сворачивает пустую рейку слева и оформляет панель загрузок в полупрозрачном стиле |
| [70-toolbar-rows.css](UI-mods/70-toolbar-rows.css) | Выравнивает кнопки слева и переносит элементы после восьмой позиции |
| [google-galaxia](google-galaxia/) | Накладывает выбранный фон на главную Google |
| [graphite.ico](assets/graphite.ico) | Серый значок для ярлыка Vivaldi |

## Установка CSS

1. Скачайте ZIP через **Code → Download ZIP** и распакуйте в постоянное место. Можно также клонировать репозиторий через Git.
2. Откройте `vivaldi://flags/#vivaldi-css-mods`. Включите **Allow CSS modifications** и перезапустите браузер.
3. Откройте **Ctrl+F12 → Appearance → Custom UI Modifications**. Выберите папку `UI-mods` и полностью перезапустите Vivaldi. [Инструкция Vivaldi](https://vivaldi.com/blog/tips/tip-9/)
4. Для отключения отдельной правки переименуйте её из `.css` в `.css.disabled` и перезапустите браузер.

## Раскладка

- **Settings → Tabs → Tab Bar Position → Left**. **Settings → Address Bar → Show Address Bar** можно отключить после переноса адресного поля в колонку.
- В редакторе (**Customize Toolbar**) разместите сверху **Workspaces**, затем **Tab Button**, **Downloads Panel**, **History Panel**, два **Space**, **Back**, **Forward**, **Reload** и **Address Field**. При необходимости добавьте два **Space** после адресного поля. [Редактор панели](https://help.vivaldi.com/desktop/appearance-customization/edit-toolbars/)
- При выключенном **Expand Tab Bar on Hover** CSS ограничивает минимальную ширину колонки примерно 260–270 CSS-пикселями. В очень узком окне в ряду может поместиться меньше восьми позиций. Workspaces и адресное поле остаются в отдельных рядах. **Space** считается позицией.
- Закрепите нужные вкладки через **Pin Tab**. В **Tabs → Pinned Tabs** снимите **Show Pinned Tabs at Full Width**. Vivaldi сам раскладывает плитки закреплённых вкладок по ширине, независимо от лимита ряда кнопок.
- Пустая рейка слева сворачивается, когда из неё удалены кнопки, выключен **Show Panel Toggle** и ни одна панель не открыта. Кнопку **Downloads Panel** держите в панели вкладок.
- Для графитового значка вынесите `graphite.ico` в постоянную папку, откройте **Свойства ярлыка → Ярлык → Сменить значок**, выберите файл. Этот способ назначает значок самому ярлыку. Значки окна и команд списка переходов Windows управляются отдельно.

## Google при открытии новой вкладки

1. В **Settings → Tabs → New Tab Page** выберите **Specific Page** и задайте `https://www.google.com/`. [Настройки новой вкладки](https://help.vivaldi.com/desktop/bookmarks-speed-dial/speed-dials/)
2. Положите своё изображение PNG в папку `google-galaxia` под именем `background.png`. Чтобы повторить фон Vivaldi, используйте файл, который выбрали в **Settings → Themes → Editor → Background**. Источник оформления сборки — [Galaxia от dave1b](https://themes.vivaldi.net/themes/EG5l4jYPJLw). Исходное изображение и его отредактированная версия в репозиторий не входят.
3. Откройте `vivaldi://extensions`, включите **Developer mode**, нажмите **Load unpacked** и выберите папку `google-galaxia`. Обновите открытую страницу Google.
4. Расширение проверяет путь страницы и накладывает CSS на главную `www.google.com`. Поиск и подсказки работают в самом Google. После изменений шаблона Google может понадобиться обновить селекторы в `home.css`.

## Две записи Vivaldi в Default apps

Windows показывает регистрации на уровне пользователя и компьютера отдельно. У одной установки обе могут указывать на один `vivaldi.exe`. Выбранные обработчики ссылок следует менять через **Settings → Apps → Default apps**. [Документация Microsoft](https://learn.microsoft.com/en-us/windows/apps/develop/launch/launch-default-apps-settings)

## Производительность

CSS не запускает сценарии и не создаёт фоновые процессы. Панель загрузок использует размытую копию фона, которую подготовил Vivaldi. Расширение выполняет одну проверку пути при загрузке страницы и использует локальную картинку.

В Windows на локальном макете в Chromium 8 из 8 проверок раскладки прошли. Медиана шести серий по 1000 изменений ширины составила 12,5 мс со штатным CSS и 8,7 мс с модом. Это сравнение конкретного макета, результаты не измеряют нагрузку открытых вкладок Vivaldi или GPU-композицию.
