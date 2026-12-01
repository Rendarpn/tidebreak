// TIDEBREAK — current: CURRENT scene setup (3 flow items + flow arrows).
'use strict';

function setupCurrent() {
  var spots = [
    ['item-fish', 1020, 300, 84, 48, 'currentItem'],
    ['item-bread', 1010, 470, 84, 51, 'currentItem'],
    ['item-barrel', 1080, 600, 66, 78, 'currentItem']
  ];
  spots.forEach(function (s) { addItem(s[0], s[1], s[2], s[3], s[4], s[5], '[E] GRAB'); });
  // v12: fewer, smaller, fainter code-drawn flow arrows (9 -> 6, 54px ->
  // 46px, alpha 0.6 -> 0.38) so the bigger diver reads in the channel
  for (var i = 0; i < 6; i++) {
    var a = scene.add.text(Phaser.Math.Between(240, 1180), Phaser.Math.Between(180, 620), '\u2192',
      { fontFamily: 'Trebuchet MS, Verdana, sans-serif', fontSize: '46px', fontStyle: 'bold', color: '#37e8ff' })
      .setDepth(3).setAlpha(0.38);
    arrows.push(a);
    scene.tweens.add({ targets: a, x: a.x + 160, alpha: 0.2, duration: Phaser.Math.Between(1800, 3000), repeat: -1,
      onRepeat: function (tw, t) { t.x = Phaser.Math.Between(240, 500); } });
  }
  toast('STRONG CURRENT \u2014 HOLD ON! Ride it \u2192');
}
