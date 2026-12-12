function traderAvatar() {
  const colors = {".":"D5F2F6",":":"BFE6F0","+":"A4D4EA","*":"F7FEFF","k":"131E38","h":"223150","j":"334970","i":"577199","y":"FFD444","g":"EA8D25","l":"FFF3A3","s":"FFE1BC","t":"F6B68F","r":"F08978","m":"993C4C","b":"2975CA","d":"224F96","v":"72C7F8","a":"C2DDF1"};
  const pixels = [
    '................................',
    '.....*......kkkkkkkk............',
    '*.........kkllllllllkk..........',
    '........kkyyyyyyyyyyyykk....*...',
    '.......khyyykhjjhjjkyyyhk..***..',
    ':::*..khyykjjjjjjhjjjkyyhk..*:::',
    '::***khyykjiiijjjjiiijkyyhk.::::',
    ':::*.kyykiiijhhhhjjjjiikyyk:::::',
    '::::khykjjjjhhhkhhjjjjjjkyhk::::',
    '::::kyykjjhhhhttkhhhhhjjkyyk::::',
    '::::kykhjhhhhtsstkhhhhhjhkyk::*:',
    '::::kykhjhkktsssstkkhkhjhkyk::::',
    '::::kkkkhkttssssssttktkhkkkk::::',
    ':::kllgkhtshhsssssshhsthkgllk:::',
    '::klyyykkksssssssssssskkkyyylk::',
    '++kllyykkskkksssssskkkskkyyllk++',
    '++kylgykkss*kssssssk*sskkyglyk++',
    '++kyyggktssjksssssskjsstkggyyk++',
    '+++kgggktssiksssssskisstkgggk+++',
    '++++kkkktrrrssssssssrrrtkkkk++++',
    '+++++kjjktssssmssmsssstkkjk++*++',
    '+++++khhhktssssmmsskikkkhhk+***+',
    '++++kkhhhhktssssssskkkkhhhkk+*++',
    '++*++kkhhhhkktsssstkkhhhhkk+++++',
    '+***++kkkhhhkkkkkkkkhhhkkk++++++',
    '++*++++kkkkkkttttttkkkkkk+++++++',
    '++++++++kkba*tttttt*abkk++*+++++',
    '++++++kkvvk***tttt***kvvkk++++++',
    '+++++kvvvbkk***dd***kkbvvvk+++++',
    '++++kvvbbbkk**bbbb**kkbbbvvk++++',
    '++++kbbbdbbkkaaddaakkbbdbbbk++++',
    '++++kbbbdbbkkaaddaakkbbdbbbk++++'
  ];
  const paths = {};
  pixels.forEach((row, y) => {
    for (let x = 0, end; x < row.length; x = end) {
      const key = row[x];
      end = x + 1;
      while (row[end] === key) end++;
      paths[key] = (paths[key] || '') + 'M' + x + ' ' + y + 'h' + (end - x) + 'v1H' + x + 'z';
    }
  });
  return '<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 32 32" shape-rendering="crispEdges" role="img" aria-label="戴黄色耳机的交易员">' +
    Object.entries(paths).map(([key,d]) => '<path fill="#' + colors[key] + '" d="' + d + '"/>').join('') + '</svg>';
}
