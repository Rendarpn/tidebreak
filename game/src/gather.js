// TIDEBREAK — gather: GATHER scene setup (12 seaweed tufts + crab).
'use strict';

function setupGather() {
  var spots = [[420, 480], [520, 560], [760, 470], [880, 560], [1010, 480], [300, 420],
               [620, 590], [1120, 560], [180, 520], [700, 420], [940, 640], [560, 470]];
  spots.forEach(function (s) { addItem('item-seaweed', s[0], s[1], 64, 87, 'seaweed', null); });
  addItem('crab', 240, 560, 120, 115, 'crab', '[E]', 0.95);
  props.push(scene.add.image(1080, 300, 'item-fish').setDepth(3).setDisplaySize(84, 48));
  props.push(scene.add.image(980, 260, 'item-fish').setDepth(3).setDisplaySize(70, 40));
  props.push(scene.add.image(1180, 340, 'item-fish').setDepth(3).setDisplaySize(62, 35));
}
