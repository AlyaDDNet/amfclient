import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { currentLocale, LOCALES, LOCALE_STORAGE_KEY, localeCode, resolveLocale, sectionLabel, setLocale, translate, translationKeys } from '../src/i18n';

test('English is the first-visit default, known stored choices persist, and invalid values fall back to English', () => {
	assert.equal(resolveLocale(null), 'en');
	assert.equal(resolveLocale(undefined), 'en');
	assert.equal(resolveLocale(''), 'en');
	assert.equal(resolveLocale('es'), 'en');
	assert.equal(resolveLocale('ru'), 'ru');
	assert.equal(resolveLocale('uk'), 'uk');
	assert.equal(localeCode('uk'), 'UA');
	assert.equal(localeCode('ru'), 'RU');
	assert.equal(LOCALE_STORAGE_KEY, 'amf-site-locale');
	assert.deepEqual(LOCALES, ['en', 'ru', 'uk']);
});

test('all locale dictionaries provide every public interface key with natural section labels', () => {
	const keys = translationKeys();
	for (const locale of LOCALES) for (const key of keys) assert.notEqual(translate(key, locale), key, `${locale}:${key}`);
	assert.equal(sectionLabel('home'), 'Home');
	assert.equal(translate('nav.features', 'ru'), 'Возможности');
	assert.equal(translate('nav.features', 'uk'), 'Можливості');
});

test('the Home wordmark tagline is translated in all supported locales without changing its brand name', () => {
	assert.equal(translate('brand.wordmarkTagline', 'en'), 'Comfort. Control. Quality.');
	assert.equal(translate('brand.wordmarkTagline', 'uk'), 'Комфорт. Контроль. Якість.');
	assert.equal(translate('brand.wordmarkTagline', 'ru'), 'Комфорт. Контроль. Качество.');
});

test('the header profile menu exposes only the protected admin link in every supported locale', async () => {
	assert.equal(translate('profile.admin', 'en'), 'Admin panel');
	assert.equal(translate('profile.admin', 'ru'), 'Админ-панель');
	assert.equal(translate('profile.admin', 'uk'), 'Адмін-панель');
	const html = await readFile(resolve('index.html'), 'utf8');
	assert.match(html, /id="profile-trigger"[^>]*aria-haspopup="menu"/);
	assert.match(html, /href="https:\/\/amf-client-presence\.amfclient\.workers\.dev\/admin"/);
	assert.equal((html.match(/role="menuitem"/g) ?? []).length, 1);
	assert.match(html, /data-i18n-attr="aria-label:profile\.admin"/);
	const menuStart = html.indexOf('<div id="profile-menu-panel"');
	const menuEnd = html.indexOf('</div>', menuStart) + '</div>'.length;
	assert.doesNotMatch(html.slice(menuStart, menuEnd), /clan|inventory|coming soon/iu);
	const main = await readFile(resolve('src/main.ts'), 'utf8');
	assert.match(main, /function initProfileMenu\(\)/);
	assert.match(main, /key==='Escape'.*close\(true\)/u);
	assert.match(main, /!target\.closest\('\.profile-menu'\)/u);
	const css = await readFile(resolve('src/style.css'), 'utf8');
	assert.match(css, /\.profile-menu-panel\[data-state=open\]/);
	assert.match(css, /@media\(prefers-reduced-motion:reduce\).*#profile-trigger/u);
});

test('desktop-only screen strings follow the selected locale immediately and keep the AMF Client title fixed', async () => {
	const original = currentLocale();
	const expected = {
		en: ['Desktop Version Only', 'AMF Client website is currently available on desktop computers. Mobile and tablet support is coming soon.', 'This APK is for Android. iPhone and iPad cannot install Android APKs.'],
		ru: ['Только для компьютеров', 'Сайт AMF Client пока доступен только на компьютерах. Поддержка телефонов и планшетов появится позже.', 'Этот APK предназначен для Android. На iPhone и iPad APK не устанавливается.'],
		uk: ["Лише для комп'ютерів", "Сайт AMF Client поки доступний лише на комп'ютерах. Підтримка телефонів і планшетів з'явиться пізніше.", 'Цей APK призначений для Android. На iPhone та iPad APK не встановлюється.'],
	} as const;
	try {
		for (const locale of LOCALES) {
			setLocale(locale);
			assert.equal(currentLocale(), locale);
			assert.deepEqual([translate('desktopOnly.title'), translate('desktopOnly.message'), translate('desktopOnly.apkNote')], expected[locale]);
		}
	} finally { setLocale(original); }
	const html = await readFile(resolve('index.html'), 'utf8');
	assert.match(html, /<h1 id="desktop-gate-title">AMF Client<\/h1>/);
	assert.match(html, /data-i18n="desktopOnly\.title"/);
	assert.match(html, /data-i18n="desktopOnly\.message"/);
	assert.match(html, /class="desktop-gate-download"[^>]*data-i18n="download\.androidGate"/);
	assert.match(html, /data-i18n="desktopOnly\.apkNote"/);
	assert.match(html, /class="discord-link" href="https:\/\/discord\.gg\/ZZGGnBvJeK"/);
	assert.match(html, /class="desktop-gate-community" href="https:\/\/discord\.gg\/ZZGGnBvJeK"/);
});

test('locale initialization never consults browser language or modifies camera data', async () => {
	const source = await readFile(resolve('src/i18n.ts'), 'utf8');
	const main = await readFile(resolve('src/main.ts'), 'utf8');
	assert.doesNotMatch(source, /navigator\.language|navigator\.languages/);
	assert.match(source, /return 'en'/);
	assert.match(main, /refreshLocalization\(\)[\s\S]*?applyTranslations\(\)/);
	assert.match(main, /on\(document,'amf-locale-change',applyWordmarkLocale\)/);
	assert.match(main, /layoutItemTranslation\(item,locale,translate\('brand\.wordmarkTagline',locale\)\)/);
	const localization = main.slice(main.indexOf('function refreshLocalization'), main.indexOf('function initLanguagePicker'));
	assert.doesNotMatch(localization, /follower\.(?:seek|goToPoint|scroll)/);
});
