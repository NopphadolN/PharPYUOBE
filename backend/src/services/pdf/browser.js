const fs = require('fs');
const path = require('path');
const os = require('os');

const isLocal = process.env.NODE_ENV !== 'production';
let browserPromise;

// สร้างโฟลเดอร์ฟอนต์และไฟล์ตั้งค่าของเราเอง แล้วบอก Chromium ให้อ่านจากที่นี่
function setupFonts(fontBase64) {
	const dir = path.join(os.tmpdir(), 'obe-fonts');
	fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(path.join(dir, 'THSarabunNew.ttf'), Buffer.from(fontBase64, 'base64'));

	const conf = path.join(dir, 'fonts.conf');
	fs.writeFileSync(conf, `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
	<include ignore_missing="yes">/etc/fonts/fonts.conf</include>
	<include ignore_missing="yes">${path.join(os.tmpdir(), 'fonts', 'fonts.conf')}</include>
	<dir>${dir}</dir>
	<cachedir>${path.join(dir, 'cache')}</cachedir>
</fontconfig>
`);
	console.log('PDF fonts ready:', conf);
	return conf;
}

async function launch(fontBase64) {
	let puppeteer;
	const options = { headless: true };

	if (isLocal) {
		puppeteer = require('puppeteer');
	} else {
		puppeteer = require('puppeteer-core');
		const mod = require('@sparticuz/chromium');
		const chromium = mod.default || mod;
		options.args = chromium.args;
		options.executablePath = await chromium.executablePath();
	}

	// Windows/Mac ใช้ฟอนต์ที่ติดตั้งในเครื่อง ส่วน Linux (Render) ใช้ฟอนต์ที่เราเตรียมให้
	if (process.platform === 'linux') {
		options.env = { ...process.env, FONTCONFIG_FILE: setupFonts(fontBase64) };
	}

	return puppeteer.launch(options);
}

// ใช้ browser ตัวเดียวร่วมกันทั้ง plan และ tqf3
async function getBrowser(fontBase64) {
	if (browserPromise) {
		const browser = await browserPromise.catch(() => null);
		if (browser && browser.connected !== false) return browser;
	}
	browserPromise = launch(fontBase64);
	return browserPromise;
}

module.exports = { getBrowser };
