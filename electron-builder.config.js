module.exports = {
  appId: 'com.abletongpt.app',
  productName: 'AbletonGPT',
  directories: { output: 'dist-electron' },
  files: [
    'dist/**/*',
    'electron-dist/**/*',
    '!node_modules/**/*',
  ],
  mac: {
    category: 'public.app-category.music',
    target: ['dmg', 'zip'],
    icon: 'assets/icon.icns',
  },
  win: {
    target: ['nsis'],
    icon: 'assets/icon.ico',
  },
  extraResources: [
    { from: 'ableton-remote-script', to: 'ableton-remote-script' },
  ],
}
