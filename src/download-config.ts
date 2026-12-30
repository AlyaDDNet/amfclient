/** Direct assets for the published AMF Client 2.1 Nova Edition release. */
export const AMF_DOWNLOAD = Object.freeze({
	version: '2.1.0',
	assetName: 'AMFClient-2.1.0-Nova-Windows-x64-Release-Portable.zip',
	url: 'https://github.com/AlyaDDNet/AMF-Client/releases/download/v2.1.0/AMFClient-2.1.0-Nova-Windows-x64-Release-Portable.zip',
	linuxAssetName: 'AMFClient-2.1.0-Nova-Linux-x86_64-Release-Portable.tar.gz',
	linuxUrl: 'https://github.com/AlyaDDNet/AMF-Client/releases/download/v2.1.0/AMFClient-2.1.0-Nova-Linux-x86_64-Release-Portable.tar.gz',
	androidAssetName: 'AMFClient-2.1.0-Nova-Android-Universal-Release.apk',
	androidUrl: 'https://github.com/AlyaDDNet/AMF-Client/releases/download/v2.1.0/AMFClient-2.1.0-Nova-Android-Universal-Release.apk',
	releaseUrl: 'https://github.com/AlyaDDNet/AMF-Client/releases/tag/v2.1.0',
});

export function downloadHref(url: string = AMF_DOWNLOAD.url): string { return url; }
