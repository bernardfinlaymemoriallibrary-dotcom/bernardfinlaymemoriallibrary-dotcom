// Short book descriptions, written for the library. One row per book: [title, author, description].
(function(){
  var rows=
[
["102 stories","Tzvi Nakar","A collection of true stories to strengthen emunah and bitachon."],
["Musawi","A Shalom","In 1970s Syria, under the watch of the secret police, Sophia dreams of freedom. A tense, dramatic story."],
["A tale of two sisters","Adeena Lieber","Ahuva Steinhardt, who is adopted, discovers that she has a twin. Meanwhile Rachel Bergmann seems to have everything, yet one question will not leave her."],
["Alone Together","Rachel Pomerantz","Riki Solomon and Reuven Klein face a wedding with no guests, while Shimon Bamberger, unsettled in yeshivah, befriends a doubtful neighbour."],
["Angels in Orange (Hatzolo on October 7th)","Nachman Seltzer","Uplifting accounts of courage, faith and miracles from United Hatzalah volunteers on October 7."],
["Dreams delayed","Ariella Schiller","Kallah Ayala Berman's trip to Kever Rochel goes terribly wrong, and she is left to cope with grief."],
["Out of step","Ariella Schiller","Ninth-grader Bella is recovering, and the ballet she loves has been taken from her."],
["Picture This","Ariella Schiller","Estee and Yonah Rosen look like the perfect couple, but big decisions are putting strain between them."],
["Price tags","Ariella Schiller","A man has taken everything and gone, and the narrator is left devastated."],
["Silent Storms","Ariella Schiller","Gali and Dovi Rothman are living with childlessness, and Dovi sinks into confusion and doubt."],
["Upper Class","Ariella Schiller","Naomi's mother is at the same school as she is, and trust between them is put to the test."],
["I cant call you mommy","As told to CB Weinfeld","The true story of Chanie Werzberger, taken from her mother at four into an unfamiliar world, and of her resilience and emunah."],
["The bamboo cradle","Avraham Schwartzbaum","A true story: an American professor and his wife adopt a Chinese baby, which leads them to discover their Jewish heritage."],
["Pride and preference","Barbara Bensoussan","A Jane Austen-style tale of Mrs. Bennett of Flatbush, her five daughters and the world of shidduchim."],
["Lie of the land","Bashie Lisker","After their estranged father dies, Rivi and her brother Gabe uncover deceptions about who he really was."],
["False Fronts","Batya Ruddel","Talia and Asher Fishman struggle to reach their son Koby, an artistic boy who is having a hard time in yeshivah."],
["Picture perfect","Batya Ruddell","Rebbetzin Leah Kletner's respected family is thrown into turmoil over her married son Zvi."],
["Ready to fly","Batya Ruddell","Inspiring short stories, each with the author's thoughts on how it came to be."],
["Running in Circles","Batya Ruddell","Rumours in a small American town follow Shimon and Gabi Steiner as their lives lead them to Israel."],
["Rocky Rhodes","Bina Scharf","The story opens with a kallah prize draw for a premium wedding package."],
["Let's appreciate everyone","Bracha Goetz","A short children's book about how we treat people with disabilities."],
["Don't look back","Bracha Rosman","Peri Silver witnesses a crime, and her family has to go into witness protection."],
["Look both ways","Bracha Rosman","Peri and Shimi Sanders are in Israel when Mr. Moskowitz's nephew turns up and they realise they are being followed."],
["Over the gate","Bracha Rosman","A story of two teenagers and friendship, set around Layla Schulman's lonely summer in the mountains and a secret in the woods."],
["Silver linings","Bracha Rosman","Short stories, including sisters selling their mother's home, an elderly chazzan and a deli owner."],
["Hold the line","Brocha Miller","Nate Berkstein has been betrayed, and Rellie Sachs, an orphan, keeps her guard up."],
["Mommy tell me more","C Wachs","Educational stories for young children, illustrated by Tirtza Peleg."],
["Search the light","Chana Devorah Kohn","Naples, 1847: political unrest divides the Loewy family."],
["Hold on tight","Chana Rochel Rubinstein","A real-life account of a family's crisis, their faith and their growth."],
["Promise me Jerusalem","Chany G. Rosengarten","A novel set in the recent past, which begins with an engagement."]
];

  function n(s){return String(s||'').toLowerCase().replace(/[^a-z0-9\u05d0-\u05ea]/g,'');}
  var map={};
  rows.forEach(function(r){map[n(r[0])+'|'+n(r[1])]=r[2];});
  var css=document.createElement('style');
  css.textContent='.bdesc{font-size:.78rem;line-height:1.45;color:var(--mid);direction:ltr;text-align:left;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.bdesc.open{display:block}.rmore{align-self:flex-start;background:none;border:none;padding:6px 0;margin-bottom:6px;font:600 .74rem Lato,system-ui,sans-serif;color:var(--copper);cursor:pointer;text-decoration:underline}';
  document.head.appendChild(css);
  // Some catalogue entries have title and author the wrong way round, so try both.
  function add(){
    document.querySelectorAll('#grid .card').forEach(function(card){
      var cw=card.querySelector('.cw[data-key]'),body=card.querySelector('.cb');
      if(!cw||!body||body.querySelector('.bdesc'))return;
      var k=cw.getAttribute('data-key').split('|||');
      var text=map[n(k[0])+'|'+n(k[1])]||map[n(k[1])+'|'+n(k[0])];
      if(!text)return;
      var p=document.createElement('div');p.className='bdesc';p.textContent=text;
      var b=document.createElement('button');b.type='button';b.className='rmore';b.textContent='Read more';b.setAttribute('aria-expanded','false');
      b.addEventListener('click',function(){var o=p.classList.toggle('open');b.textContent=o?'Show less':'Read more';b.setAttribute('aria-expanded',o);});
      var after=body.querySelector('.ca')||body.querySelector('.ct');
      after.parentNode.insertBefore(p,after.nextSibling);
      p.parentNode.insertBefore(b,p.nextSibling);
    });
  }
  var grid=document.getElementById('grid');
  if(grid){new MutationObserver(add).observe(grid,{childList:true});add();}
})();
