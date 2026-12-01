from pathlib import Path
import json, html, zipfile, copy

ROOT=Path(__file__).parent
OUT=ROOT/'rebook-figma-plugin'
OUT.mkdir(parents=True,exist_ok=True)
C={'brand':'#9B673F','ink':'#6D472A','accent':'#B27C52','card':'#F8E9DA','field':'#FFF8F0','muted':'#9A8C80','line':'#E9DDD2','white':'#FFFFFF','orange':'#ED9362'}
ICONS={
'back':'<path d="m15 5-7 7 7 7"/>',
'search':'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',
'check':'<path d="m5 12 4 4L19 6"/>',
'book':'<path d="M12 5C8 2 4 3 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-1-6-2-10 1Zm0 0v16M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
'shield':'<path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6Z"/><path d="m8 12 3 3 5-6"/>',
'mail':'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 5 9 8 9-8"/>',
'cap':'<path d="m2 8 10-5 10 5-10 5L2 8Zm4 3v6l6 3 6-3v-6m4-3v10"/>',
'heart':'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
'pin':'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
'home':'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3Z"/>',
'plus':'<circle cx="12" cy="12" r="10"/><path d="M12 6v12M6 12h12"/>',
'chat':'<path d="M3 3h18v15H8l-5 4V3Z"/><circle cx="7" cy="10" r=".5"/><circle cx="12" cy="10" r=".5"/><circle cx="17" cy="10" r=".5"/>',
'user':'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="8" r="3"/><path d="M5 19a7 7 0 0 1 14 0"/>',
'send':'<path d="m3 3 18 9-18 9 4-9-4-9Zm4 9h14"/>',
'more':'<circle cx="4" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="20" cy="12" r="1"/>',
'filter':'<path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-8 0v6"/>',
'arrow':'<path d="M5 12h14m-6-6 6 6-6 6"/>'}
def T(s,size=14,color='ink',weight='Regular',w=None,name=None):
 d={'kind':'text','text':s,'size':size,'color':color,'weight':weight,'name':name or s}
 if w:d['w']=w
 return d
def F(name,w,h=None,children=None,**kw):
 d={'kind':'frame','name':name,'w':w,'children':children or [],'dir':'VERTICAL','gap':12}
 if h is not None:d['h']=h
 d.update(kw);return d
def I(name,size=24,color='brand'):return {'kind':'icon','name':name,'w':size,'h':size,'color':color}
def INST(key,w=None,**overrides):
 d={'kind':'instance','component':key,'overrides':overrides,'name':key}
 if w:d['w']=w
 return d
def IMG(w=62,h=80,source='7:304',name='Book cover'):
 return {'kind':'image','w':w,'h':h,'source':source,'name':name}
def row(name,children,w=354,h=None,**kw):return F(name,w,h,children,dir='HORIZONTAL',**kw)
def space(h):return F('Space',1,h,gap=0)
def primary(label,w=354):return INST('Button / Primary',w,Label=label)
def chip(label,selected=False,w=106):return INST('Chip / '+('Selected' if selected else 'Default'),w,Label=label)
def prefchip(label,selected=False):return {'kind':'preference','name':'Preference / '+label,'label':label,'selected':selected,'w':106,'h':44}
def verified(label='NCCU student verified'):return INST('Badge / Verified',Label=label)
def body(children,y=62,gap=18):return F('Content',354,None,children,x=24,y=y,gap=gap)
def nav(title):return row('Navigation',[I('back'),T(title,18,weight='Semi Bold'),I('more')],h=34,align='CENTER',justify='SPACE_BETWEEN')
def tabs(active):
 children=[]
 for key,label in [('home','Home'),('search','Search'),('plus','Sell'),('chat','Chat'),('user','Profile')]:
  children.append(F('Tab / '+label,65,44,[I(key,27,'brand' if label==active else 'accent'),T(label,11,'ink' if label==active else 'muted','Medium')],align='CENTER',gap=4,link={'Home':'home','Search':'search','Chat':'inbox','Sell':'sell','Profile':'profile'}.get(label)))
 return F('Bottom navigation',402,63,children,dir='HORIZONTAL',gap=10,pad=12,x=0,y=811,bg='white',borderTop=True)

components={
'Button / Primary':F('Button / Primary',354,50,[T('Continue',15,'white','Semi Bold',name='Label')],bg='brand',radius=6,align='CENTER',justify='CENTER',gap=0),
'Button / Secondary':F('Button / Secondary',354,48,[T('Skip for now',14,'brand','Semi Bold',name='Label')],bg='card',radius=6,align='CENTER',justify='CENTER',gap=0),
'Chip / Default':F('Chip / Default',106,44,[T('Economics',12,'ink','Medium',name='Label')],bg='card',radius=4,align='CENTER',justify='CENTER',gap=0),
'Chip / Selected':F('Chip / Selected',106,44,[T('Economics',12,'white','Medium',name='Label')],bg='brand',radius=4,align='CENTER',justify='CENTER',gap=0),
'Badge / Verified':row('Badge / Verified',[I('shield',14),T('NCCU student verified',11,'brand','Medium',name='Label')],w=170,h=26,bg='field',radius=4,pad=5,gap=5,align='CENTER'),
'Book / Seller listing':row('Book / Seller listing',[
 IMG(),F('Book information',232,100,[T('Foundation of Economics',14,weight='Semi Bold',w=232,name='Title'),T('8th edition · Very good',11,'muted',name='Meta'),T('Doris Huang',12,'brand','Medium',name='Seller'),row('Price and favorite',[T('NT$ 1,000',18,weight='Semi Bold',name='Price'),I('heart',21)],w=232,h=26,justify='SPACE_BETWEEN',align='CENTER')],gap=4)
],w=354,h=128,bg='card',radius=4,pad=14,gap=14),
}

signup=[body([
 F('Brand mark',54,54,[I('book',30)],bg='card',radius=10,align='CENTER',justify='CENTER',gap=0),
 F('Welcome heading',354,None,[T('Welcome to\nReBook NCCU',32,'brand','Bold',w=354),T('Your campus. Your next chapter.',16,'muted')],gap=12),
 F('Email verification',354,None,[T('NCCU student email',15,weight='Semi Bold'),row('Email field',[I('mail',21),T('Enter your student email',15,'muted')],h=56,bg='field',radius=8,pad=16,gap=12,align='CENTER'),row('Send code row',[T('We’ll send a 6-digit code.',13,'muted'),T('Send code',14,'accent','Semi Bold')],h=24,justify='SPACE_BETWEEN'),space(2),T('Verification code',15,weight='Semi Bold'),row('Code input',[F('Digit '+str(i+1),49,52,[T('—',20,'muted')],bg='field',radius=6,align='CENTER',justify='CENTER',gap=0) for i in range(6)],h=52,gap=12),row('Resend code',[T('Check your student inbox.',12,'muted'),T('Resend code',13,'accent','Medium')],h=20,justify='SPACE_BETWEEN')],gap=12),
 dict(primary('Verify & continue'),link='preferences'),
 row('Private verification',[I('shield',20),T('Student-only trading. Your email stays private.',12,'muted')],h=24,gap=8,align='CENTER'),
 T('By continuing, you agree to our Terms & Privacy Policy.',11,'muted',w=354)
],y=86,gap=27)]

prefs=[body([
 row('Preference navigation',[I('back'),T('Skip for now',13,'accent','Medium')],h=30,justify='SPACE_BETWEEN',link='home'),
 row('Progress',[F('Step 1',171,3,bg='brand'),F('Step 2',171,3,bg='brand')],h=3,gap=12),
 F('Preference heading',354,None,[T('Make it your bookshelf',26,weight='Bold'),T('Choose your department and interests.\nWe’ll help you find books for your next class.',14,'muted',w=354)],gap=12),
 verified(),
 F('Department picker',354,None,[row('Department title',[T('Your department',16,weight='Semi Bold'),T('Select one',11,'muted')],h=22,justify='SPACE_BETWEEN'),row('Department 1',[chip('MIS',True),chip('STAT'),chip('PSY')],gap=18,h=44),row('Department 2',[chip('ECON'),chip('Accounting'),chip('Other')],gap=18,h=44)],gap=12),
 F('Interests picker',354,None,[row('Interest title',[T('What are you looking for?',16,weight='Semi Bold'),T('Select any',11,'muted')],h=22,justify='SPACE_BETWEEN'),row('Interest 1',[prefchip('Required',True),prefchip('General Ed',True),prefchip('Languages')],gap=18,h=44),row('Interest 2',[prefchip('Business',True),prefchip('Social Science'),prefchip('Literature')],gap=18,h=44)],gap=12),
 row('Preference hint',[I('cap',33),T('Class essentials. New discoveries.\nChange your preferences anytime.',13,'ink',w=277)],h=78,bg='card',pad=16,gap=12,radius=4,align='CENTER'),
 dict(primary('Explore books'),link='home')
],y=58,gap=24)]

def CHECK(label,checked=False,w=155):return {'kind':'checkbox','name':'Checkbox / '+label,'label':label,'checked':checked,'w':w,'h':36}
def RANGE():return {'kind':'range','name':'Price range','w':326,'h':87}
search=[body([
 row('Search header',[I('back'),F('Search field',314,42,[I('search',20),T('economics',15),T('×',19,'muted')],dir='HORIZONTAL',bg='field',radius=22,pad=10,gap=9,align='CENTER')],h=42,gap=16),
 F('Detailed filters',354,None,[row('Filter heading',[T('Refine your search',17,weight='Semi Bold'),T('Reset',13,'accent','Medium')],w=326,h=24,justify='SPACE_BETWEEN'),RANGE(),F('Edition selection',326,None,[T('Book edition',14,weight='Semi Bold'),row('Edition options',[CHECK('Latest edition',True),CHECK('Earlier editions',True)],w=326,h=36,gap=16),row('More edition options',[CHECK('International'),CHECK('Translated')],w=326,h=36,gap=16)],gap=4),row('Book condition',[T('Condition',14,weight='Semi Bold'),chip('Any',True,68),chip('Like new',False,91),chip('Good',False,68)],w=326,h=36,gap=8,align='CENTER'),dict(primary('Apply filters',326),name='Apply filters')],pad=14,bg='field',radius=8,gap=10),
 row('Results heading',[T('2 books found',17,weight='Semi Bold'),T('Newest first ↓',12,'accent','Medium')],h=26,justify='SPACE_BETWEEN',align='CENTER'),
 F('Scrollable results',354,268,[dict(INST('Book / Seller listing',Title='Foundation of Economics',Meta='8th edition · Very good',Seller='Doris Huang',Price='NT$ 1,000'),link='product'),dict(INST('Book / Seller listing',Title='Foundation of Economics',Meta='8th edition · Good',Seller='Alex Chen',Price='NT$ 980',Image='7:304'),link='product-economics-980')],gap=12,scroll=True)
],y=50,gap=15),tabs('Search')]

def detail_row(label,value,name=None):
 right=T(value,16,weight='Medium',w=234,name=name)
 right['textAlign']='RIGHT'
 return row(label+' details',[T(label,15,'muted',w=80),right],w=326,gap=12)

product=[body([
 nav('Book details'),
 F('Gallery',354,156,[IMG(100,132)],bg='card',radius=6,align='CENTER',justify='CENTER',gap=0),
 F('Product summary',354,None,[T('Foundation of Economics',23,weight='Bold',w=354,name='Product title'),F('Edition and price / stacked',354,None,[T('8th edition · English',15,'accent','Medium',w=354,name='Product edition'),T('NT$ 1,000',24,'brand','Semi Bold',w=354,name='Product price')],gap=6)],gap=8),
 F('Book details',354,None,[detail_row('Format','Paperback'),detail_row('Condition','Very good','Product condition'),detail_row('Course','ECON · Intro to Economics','Product course')],bg='field',pad=14,radius=6,gap=9),
 F('Condition description',354,None,[T('About this book',18,weight='Semi Bold'),T('Clean pages with light pencil notes in the first two chapters. No missing pages.',16,'ink',w=354,name='Product description')],gap=8),
 row('Seller',[F('Avatar',40,40,[T('DH',14,'brand','Bold')],bg='card',radius=20,align='CENTER',justify='CENTER'),F('Seller info',256,None,[T('Doris Huang · Student verified',14,weight='Semi Bold'),T('NCCU campus pickup · Arrange in chat',13,'muted')],gap=5),I('arrow',18)],h=62,pad=8,gap=10,bg='field',radius=6,align='CENTER')
],y=48,gap=12),F('Product actions',354,56,[INST('Button / Secondary',104,Label='Save'),dict(primary('View buyer chat',238),link='chat')],dir='HORIZONTAL',x=24,y=738,pad=0,gap=12,bg='white'),tabs('Home')]

def bubble(s,mine,h):return row('Buyer message' if mine else 'Seller message',[F('Message bubble',286,h,[T(s,13,'white' if mine else 'ink',w=260)],bg='brand' if mine else 'card',radius=8,pad=13,gap=0)],h=h,justify='MAX' if mine else 'MIN')
chat=[body([
 row('Chat navigation',[I('back'),F('Seller identity',274,42,[T('Doris Huang',18,weight='Semi Bold'),T('✓ NCCU student verified',11,'accent')],gap=5),I('more')],h=42,gap=16,align='CENTER'),
 dict(row('Linked book',[IMG(40,54),F('Linked book info',238,54,[T('Foundation of Economics',14,weight='Semi Bold'),T('NT$ 1,000 · Available',12,'brand','Medium')],gap=9),I('arrow',19)],h=78,bg='card',radius=4,pad=12,gap=12,align='CENTER'),link='product'),
 F('Timestamp',354,15,[T('Today, 14:20',10,'muted')],align='CENTER',gap=0),
 F('Conversation',354,None,[bubble('Hi! Is this book still available?\nAre there any notes inside?',True,60),bubble('Yes! Just a few pencil notes in the\nfirst two chapters. The rest is clean.',False,60),bubble('Great, NT$ 1,000 works for me.\nCan we meet at the library tomorrow?',True,60),bubble('Sure! How about 3 PM at the entrance?',False,44),row('Meetup proposal',[I('pin',26),F('Meetup information',271,None,[T('Campus meetup',12,'accent','Semi Bold'),T('Tomorrow, 3 PM · NCCU Library',13,weight='Semi Bold'),T('Confirm the details with your seller.',10,'muted')],gap=6)],h=84,bg='field',radius=4,pad=14,gap=10,align='CENTER'),row('Read receipt',[T('Read 14:26',10,'muted')],h=14,justify='MAX')],gap=14),
 row('Quick replies',[chip('Sounds good!',False,112),chip('More photos?',False,121),chip('Thanks!',False,97)],h=44,gap=12)
],y=58,gap=20),F('Message composer',402,63,[I('plus',23),F('Message input',276,40,[T('Write a message…',14,'muted')],bg='field',radius=20,pad=12,justify='CENTER',gap=0),I('send',24)],x=0,y=799,dir='HORIZONTAL',gap=12,pad=14,bg='white',align='CENTER',borderTop=True)]

def field(label,value,h=46):
 return F('Field / '+label,354,None,[T(label,13,'muted','Medium'),F('Input / '+label,354,h,[T(value,15,w=322)],bg='field',radius=6,pad=16,justify='CENTER',gap=0)],gap=6)

sell=[body([
 row('Sell header',[T('Sell a book',27,weight='Bold'),I('book',27)],h=38,justify='SPACE_BETWEEN',align='CENTER'),
 T('Your next chapter starts with someone else.',14,'muted',w=354),
 row('Upload photos',[F('Book preview',78,96,[IMG(58,76,'7:307')],bg='card',radius=6,align='CENTER',justify='CENTER'),F('Add photos',260,96,[I('plus',24),T('Add up to 5 photos',14,'accent','Medium'),T('Cover, edition & condition',11,'muted')],bg='field',radius=6,align='CENTER',justify='CENTER',gap=5)],h=96,gap=16),
 field('Book title','Financial Accounting with IFRS'),
 row('Edition and price fields',[F('Edition field',171,None,[T('Edition',13,'muted','Medium'),F('Edition input',171,46,[T('4th · English',15)],bg='field',radius=6,pad=12,justify='CENTER',gap=0)],gap=6),F('Price field',171,None,[T('Price (NT$)',13,'muted','Medium'),F('Price input',171,46,[T('900',15)],bg='field',radius=6,pad=12,justify='CENTER',gap=0)],gap=6)],gap=12),
 field('Condition','Good · light highlights'),field('Description','All chapters and practice questions included.',64),
 row('Pickup note',[I('pin',20),T('NCCU campus pickup · arrange in chat',13,'muted')],h=30,gap=8,align='CENTER'),
 dict(primary('Publish listing'),link='published')
],y=54,gap=16),tabs('Sell')]

published=[body([
 F('Published icon',70,70,[I('check',36)],bg='card',radius=35,align='CENTER',justify='CENTER'),T('Your book is listed!',27,weight='Bold',w=354),T('Your listing is ready for the NCCU community.',15,'muted',w=354),
 INST('Book / Seller listing',Title='Financial Accounting with IFRS',Meta='4th edition · Good',Seller='Doris Huang',Price='NT$ 900',Image='7:307'),
 dict(primary('View listing'),link='product-accounting'),dict(INST('Button / Secondary',Label='Back to my profile'),link='profile')
],y=124,gap=24),tabs('Sell')]

def conversation_row(seller,initials,title,message,time,count,target):
 return row('Conversation / '+target,[F('Avatar / '+initials,48,48,[T(initials,16,'brand','Bold')],bg='card',radius=24,align='CENTER',justify='CENTER',gap=0),F('Conversation preview',236,None,[T(seller,16,weight='Semi Bold'),T(title,12,'accent',w=236),T(message,13,'muted',w=236)],gap=5),F('Conversation status',36,64,[T(time,10,'muted'),F('Unread badge',22,22,[T(str(count),11,'white','Semi Bold')],bg='brand' if count else 'white',radius=11,align='CENTER',justify='CENTER',gap=0) if count else space(22)],align='CENTER',gap=14)],h=108,gap=12,align='CENTER',link=target)

THREADS=[
 ('Alex Chen','AC','Foundation of Economics · NT$ 980','Yes, it is still available!','14:32',2,'chat-economics-980','Buying'),
 ('Wayne Huang','WH','Foundation of Economics · NT$ 1,000','See you at the library tomorrow.','14:26',1,'chat','Selling'),
 ('Princess Chen','PC','Financial Accounting with IFRS','Are the practice questions included?','1d',0,'chat-accounting','Selling'),
 ('Ling Kwong','LK','Business Calculus · NT$ 300','Can we meet on campus?','Mon',0,'chat-calculus','Selling'),
 ('Emily Lin','EL','Financial Accounting with IFRS · NT$ 850','Yes, all questions are included.','Sun',0,'chat-buying-accounting','Buying'),
 ('Kevin Wu','KW','Business Calculus · NT$ 280','I can meet at the library.','Sat',0,'chat-buying-calculus','Buying')]
def make_inbox(mode='All chats'):
 return [body([
 row('Inbox header',[T('Messages',28,weight='Bold'),I('more')],h=38,justify='SPACE_BETWEEN',align='CENTER'),
 row('Chat search',[I('search',20),T('Search conversations',14,'muted')],h=46,bg='field',radius=23,pad=13,gap=12,align='CENTER'),
 row('Inbox filters',[dict(chip(label,label==mode,108),name='Inbox filter / '+label,link={'All chats':'inbox','Buying':'inbox-buying','Selling':'inbox-selling'}[label]) for label in ['All chats','Buying','Selling']],h=44,gap=15),
 T('RECENT CONVERSATIONS',11,'muted','Semi Bold'),
 F('Conversation list',354,432,[conversation_row(*t[:7]) for t in THREADS if mode=='All chats' or t[7]==mode],gap=0,scroll=True),
 row('Inbox trust',[I('shield',18),T('Trade with verified NCCU students.',12,'muted')],h=28,gap=8,align='CENTER')
 ],y=54,gap=18),tabs('Chat')]
inbox=make_inbox()

# Keep Doris as the account owner; each chat header shows the other person.
buyerChatTemplate=copy.deepcopy(chat)
def make_chat(name,role,title,price,source,product_key):
 result=copy.deepcopy(buyerChatTemplate)
 def walk(n):
  if n.get('kind')=='text':
   if n['text']=='Doris Huang':n['text']=name
   elif n['text']=='✓ NCCU student verified':n['text']=role+' · '+('Buyer' if role=='Selling' else 'Seller')+' · NCCU verified'
   elif n['text']=='Foundation of Economics':n['text']=title
   else:n['text']=n['text'].replace('NT$ 1,000',price).replace('Confirm the details with your seller.','Confirm the details with your '+('buyer.' if role=='Selling' else 'seller.'))
  if n.get('kind')=='image':n['source']=source
  if n.get('name')=='Linked book':n['link']=product_key
  if n.get('name')=='back':n['link']='inbox'
  if role=='Selling' and n.get('name') in ['Buyer message','Seller message']:
   own=n['name']=='Seller message';n['justify']='MAX' if own else 'MIN';n['children'][0]['bg']='brand' if own else 'card';n['children'][0]['children'][0]['color']='white' if own else 'ink'
  for c in n.get('children',[]):walk(c)
 walk({'children':result})
 return result
chat=make_chat('Wayne Huang','Selling','Foundation of Economics','NT$ 1,000','7:304','product')
sellerChatTemplates={
 'chat-accounting':make_chat('Princess Chen','Selling','Financial Accounting with IFRS','NT$ 900','7:307','product-accounting'),
 'chat-calculus':make_chat('Ling Kwong','Selling','Business Calculus','NT$ 300','7:310','product-calculus')}
def buying_product(seller,initials,title,edition,price,course,source,chat_key):
 result=copy.deepcopy(product)
 def walk(n):
  values={'Product title':title,'Product edition':edition,'Product price':price,'Product course':course,'Product condition':'Good','Product description':'A clean study copy with light notes. All chapters are included.'}
  if n.get('name') in values:n['text']=values[n['name']]
  if n.get('kind')=='text':
   n['text']=n['text'].replace('Doris Huang · Student verified',seller+' · Student verified')
   if n['text']=='DH':n['text']=initials
  if n.get('kind')=='image':n['source']=source
  if n.get('overrides',{}).get('Label') in ['Chat with seller','View buyer chat']:n['link']=chat_key;n['overrides']['Label']='Chat with seller'
  if n.get('name')=='back':n['link']='inbox-buying'
  for c in n.get('children',[]):walk(c)
 walk({'children':result});return result
buyerAccounting=buying_product('Emily Lin','EL','Financial Accounting with IFRS','4th edition · English','NT$ 850','Accounting · Financial Accounting','7:307','chat-buying-accounting')
buyerCalculus=buying_product('Kevin Wu','KW','Business Calculus','14th edition · English','NT$ 280','Business · Calculus','7:310','chat-buying-calculus')
buyerAccountingChat=make_chat('Emily Lin','Buying','Financial Accounting with IFRS','NT$ 850','7:307','product-buying-accounting')
buyerCalculusChat=make_chat('Kevin Wu','Buying','Business Calculus','NT$ 280','7:310','product-buying-calculus')

profile=[body([
 row('Profile header',[T('My profile',28,weight='Bold'),I('more')],h=38,justify='SPACE_BETWEEN',align='CENTER'),
 row('Profile identity',[F('Profile avatar',70,70,[T('DH',24,'brand','Bold')],bg='card',radius=35,align='CENTER',justify='CENTER'),F('Profile name',266,None,[T('Doris Huang',23,weight='Bold'),T('NCCU student verified',13,'accent','Medium'),T('Business · NCCU campus',13,'muted')],gap=6)],h=86,gap=18,align='CENTER'),
 row('Profile stats',[F('Listings stat',102,66,[T('3',23,'brand','Bold'),T('Active listings',12,'muted')],align='CENTER',gap=4),F('Sold stat',102,66,[T('8',23,'brand','Bold'),T('Books sold',12,'muted')],align='CENTER',gap=4),F('Rating stat',102,66,[T('4.9',23,'brand','Bold'),T('Seller rating',12,'muted')],align='CENTER',gap=4)],h=94,bg='field',radius=8,pad=14,gap=10),
 row('My listings title',[T('My listings',18,weight='Semi Bold'),T('View all',13,'accent','Medium')],h=28,justify='SPACE_BETWEEN',link='sell'),
 dict(INST('Book / Seller listing',Title='Financial Accounting with IFRS',Meta='4th edition · Good',Seller='Doris Huang',Price='NT$ 900',Image='7:307'),link='product-accounting'),
 F('Profile menu',354,None,[row('Saved books',[I('heart',22),T('Saved books',16),I('arrow',18)],h=52,gap=14,align='CENTER',link='search'),row('Edit preferences',[I('filter',22),T('My preferences',16),I('arrow',18)],h=52,gap=14,align='CENTER',link='preferences'),row('My messages',[I('chat',22),T('My messages',16),I('arrow',18)],h=52,gap=14,align='CENTER',link='inbox')],gap=4),
 T('Verified campus. Trusted connections.',12,'muted')
],y=54,gap=20),tabs('Profile')]

departmentDefinition=prefs[0]['children'][4]
prefs[0]['children'][4]={'kind':'department','name':'Department selector','w':354,'h':134}
SCREENS=[{'key':k,'name':n,'children':c} for k,n,c in [('signup','01 · Sign up & verification',signup),('preferences','02 · Preferences',prefs),('search','04 · Search results',search),('product','05 · Book details',product),('chat','06 · Buyer–seller chat',chat),('sell','07 · Sell a book',sell),('profile','08 · My profile',profile),('inbox','09 · Messages',inbox),('published','10 · Listing published',published),('inbox-buying','11 · Messages · Buying',make_inbox('Buying')),('inbox-selling','12 · Messages · Selling',make_inbox('Selling')),('product-buying-accounting','13 · Buying · Accounting',buyerAccounting),('chat-buying-accounting','14 · Buying · Emily Lin',buyerAccountingChat),('product-buying-calculus','15 · Buying · Calculus',buyerCalculus),('chat-buying-calculus','16 · Buying · Kevin Wu',buyerCalculusChat)]]
DATA={'buyerChatTemplate':buyerChatTemplate,'sellerChatTemplates':sellerChatTemplates,'department':departmentDefinition,'colors':C,'icons':ICONS,'components':components,'screens':SCREENS}
(ROOT/'design-spec.json').write_text(json.dumps(DATA,ensure_ascii=False,indent=2))

def resolve(d):
 if d['kind']!='instance':return d
 import copy
 t=copy.deepcopy(components[d['component']]);t['name']=d.get('name',d['component']);t.update({k:v for k,v in d.items() if k in ('w','h','x','y','link')})
 if d['component']=='Book / Seller listing':t['price']=int(d['overrides']['Price'].split(' ')[-1].replace(',',''));t['edition']='latest'
 ov=d.get('overrides',{})
 def walk(n):
  if n['kind']=='text' and n.get('name') in ov:n['text']=ov[n['name']]
  if n['kind']=='image' and 'Image'in ov:n['source']=ov['Image']
  for c in n.get('children',[]):walk(c)
 walk(t);return t
def render(d):
 if d['kind']=='department':return '<div class="department-selector">'+render(departmentDefinition)+'</div>'
 d=resolve(d);kind=d['kind'];st=[]
 if kind=='preference':return '<button class="preference '+('selected' if d['selected'] else '')+'" aria-pressed="'+str(d['selected']).lower()+'">'+html.escape(d['label'])+'</button>'
 if 'x'in d or 'y'in d:st+=['position:absolute',f"left:{d.get('x',0)}px",f"top:{d.get('y',0)}px"]
 if 'w'in d:st+=[f"width:{d['w']}px"]
 if 'h'in d:st+=[f"height:{d['h']}px"]
 st+=['flex-shrink:0']
 if kind=='text':
  st += [f"font-size:{d['size']}px",f"font-weight:{{'Regular':400,'Medium':500,'Semi Bold':600,'Bold':700}}"]
  st[-1]=f"font-weight:{ {'Regular':400,'Medium':500,'Semi Bold':600,'Bold':700}[d['weight']] }"
  st += [f"color:{C[d['color']]}",'line-height:1.35','white-space:pre-wrap']
  if d.get('textAlign'):st+=['text-align:'+d['textAlign'].lower()]
  return '<div class="text" style="'+';'.join(st)+'">'+html.escape(d['text'])+'</div>'
 if kind=='icon':
  svg=f'<svg width="{d["w"]}" height="{d["h"]}" viewBox="0 0 24 24" fill="none" stroke="{C[d["color"]]}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">{ICONS[d["name"]]}</svg>'
  return '<div data-icon="'+d['name']+'"'+(' data-link="'+d['link']+'"' if d.get('link') else '')+' style="'+';'.join(st)+'">'+svg+'</div>'
 if kind=='image':
  title={'7:304':'Foundations of\nEconomics','7:307':'Financial\nAccounting','7:310':'Business\nCalculus'}[d['source']]
  bg={'7:304':'#08646A','7:307':'#699DB7','7:310':'#394F8F'}[d['source']]
  return '<div class="book" style="'+';'.join(st)+f';background:{bg}"><span>{html.escape(title)}</span><b>ReBook</b></div>'
 if kind=='checkbox':
  key={'Latest edition':'latest','Earlier editions':'earlier','International':'international','Translated':'translated'}[d['label']]
  return '<label class="edition-check" style="'+';'.join(st)+'"><input type="checkbox" data-edition="'+key+'" '+('checked' if d['checked']else '')+'>'+html.escape(d['label'])+'</label>'
 if kind=='range':
  return '<div class="range-control" style="'+';'.join(st)+'"><div class="range-heading"><b>Price range</b><output id="price-output">NT$ 0 – 1,000</output></div><div class="range-rails"><div class="range-track"></div><input aria-label="Minimum price" type="range" min="0" max="2000" step="10" value="0" id="price-min"><input aria-label="Maximum price" type="range" min="0" max="2000" step="10" value="1000" id="price-max"></div><div class="range-limits"><span>NT$ 0</span><span>NT$ 2,000</span></div></div>'
 st+=['display:flex','flex-direction:'+('row' if d.get('dir')=='HORIZONTAL' else 'column'),f"gap:{d.get('gap',0)}px",f"padding:{d.get('pad',0)}px",f"border-radius:{d.get('radius',0)}px"]
 if d.get('bg'):st+=['background:'+C[d['bg']]]
 st+=['align-items:'+{'MIN':'flex-start','CENTER':'center','MAX':'flex-end'}.get(d.get('align'),'flex-start')]
 if d.get('justify'):st+=['justify-content:'+{'MIN':'flex-start','CENTER':'center','MAX':'flex-end','SPACE_BETWEEN':'space-between'}[d['justify']]]
 if d.get('borderTop'):st+=['border-top:1px solid '+C['line']]
 if d.get('scroll'):st+=['overflow-y:auto','scrollbar-width:thin','scrollbar-color:#B27C52 #FFF8F0']
 link=' data-link="'+d['link']+'"' if d.get('link') else ''
 if 'price'in d:link+=' data-book-price="'+str(d['price'])+'" data-book-edition="'+d['edition']+'"'
 link+=' data-name="'+html.escape(d.get('name',''),quote=True)+'"'
 return '<div'+link+' style="'+';'.join(st)+'">'+''.join(render(c) for c in d.get('children',[]))+'</div>'

panels=''.join('<article id="'+s['key']+'"><h2>'+html.escape(s['name'])+'</h2><div class="phone">'+''.join(render(c)for c in s['children'])+'</div></article>' for s in SCREENS)
preview='''<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ReBook NCCU · 延伸設計</title><style>
*{box-sizing:border-box}body{margin:0;background:#F3EEE8;color:#6D472A;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}header{padding:30px 38px 20px;position:sticky;left:0;top:0;background:#F3EEE8;z-index:2}h1{font-size:27px;margin:0 0 10px;color:#9B673F}header p{font-size:13px;line-height:1.7;margin:0;color:#8E7864}.strip{display:flex;gap:32px;padding:15px 38px 40px;width:max-content}h2{font-size:14px;margin:0 0 14px;font-weight:600}.phone{position:relative;width:402px;height:874px;background:white;overflow:hidden;box-shadow:0 5px 30px #6D472A0E}.text{flex-shrink:0}.book{color:white;display:flex;flex-direction:column;justify-content:space-between;padding:8px;font-family:Georgia,serif;box-shadow:2px 2px 3px #0002;overflow:hidden;background-image:linear-gradient(135deg,#ffffff20,transparent)}.book span{font-size:clamp(7px,1vw,14px);line-height:1.25;white-space:pre-line}.book b{font-family:Inter,sans-serif;font-size:6px;letter-spacing:1px;opacity:.7}[data-link]{cursor:pointer}button{background:#9B673F;color:white;border:0;padding:9px 16px;border-radius:5px;cursor:pointer;margin-top:14px}body.fit .strip{transform:scale(.56);transform-origin:top left}body.fit{overflow-x:hidden}body.fit .strip{margin-bottom:-380px}#toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#6D472A;color:white;padding:12px 22px;border-radius:6px;display:none;z-index:8;font-size:13px}
</style><header><h1>ReBook NCCU · 延伸設計</h1><p>依照你的首頁：白底、奶茶棕文字、淺杏卡片、Inter 字體與英文介面。所有畫面維持 402 × 874。<br>本頁是設計預覽；Figma 匯入時會使用你原本的三張書封，並建立可編輯文字與元件。信箱驗證、刊登資料與訊息發送為示意。</p><button onclick="document.body.classList.toggle('fit')">切換總覽 / 原尺寸</button> <button data-demo-listing data-link="product-accounting" onclick="showListing('product-accounting')">展示會計學商品頁</button> <button data-demo-listing data-link="product-calculus" onclick="showListing('product-calculus')">展示微積分商品頁</button> <button data-link="sell">展示 Sell</button> <button data-link="profile">展示 Profile</button> <button data-link="inbox">展示聊天室列表</button></header><main class="strip">'''+panels+'''</main><div id="toast"></div><script>document.querySelectorAll('[data-link]:not([data-demo-listing])').forEach(n=>n.onclick=()=>{let k=n.dataset.link;let d=document.getElementById(k);if(d){document.body.classList.remove('fit');d.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'})}else{let t=document.getElementById('toast');t.textContent='返回你原本的首頁（Figma 匯入後會連接）';t.style.display='block';setTimeout(()=>t.style.display='none',2600)}});</script></html>'''
preview=preview.replace('</style>','''.preference{width:106px;height:44px;margin:0;background:#F8E9DA;color:#6D472A;font-size:12px;font-weight:500;padding:0}.preference.selected{background:#9B673F;color:white}svg{display:block}.edition-check{display:flex;align-items:center;gap:8px;font-size:13px;color:#6D472A;cursor:pointer}.edition-check input{width:20px;height:20px;accent-color:#9B673F;margin:0}.range-heading,.range-limits{display:flex;justify-content:space-between;font-size:13px}.range-heading output{color:#9B673F;font-weight:600}.range-limits{font-size:11px;color:#9A8C80}.range-rails{position:relative;height:44px;margin-top:5px}.range-track{position:absolute;height:4px;left:10px;right:10px;top:20px;background:#E9DDD2;border-radius:2px}.range-rails input{appearance:none;-webkit-appearance:none;background:transparent;position:absolute;left:0;width:100%;height:44px;margin:0;pointer-events:none}.range-rails input::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:22px;height:22px;border:2px solid #9B673F;border-radius:50%;background:white;pointer-events:auto;cursor:ew-resize}.range-rails input:focus-visible{outline:2px solid #9B673F}button:focus-visible,[data-link]:focus-visible{outline:2px solid #9B673F}</style>''')
preview=preview.replace('</body>','')
preview=preview.replace('</html>',r'''<script>
document.querySelectorAll('.department-selector [data-name^="Chip / "]').forEach(n=>{n.style.cursor='pointer';n.onclick=()=>{document.querySelectorAll('.department-selector [data-name^="Chip / "]').forEach(c=>{c.style.background=c===n?'#9B673F':'#F8E9DA';c.querySelector('.text').style.color=c===n?'#FFFFFF':'#6D472A';c.setAttribute('aria-selected',String(c===n))})}});
document.querySelectorAll('.preference').forEach(n=>n.onclick=()=>{n.classList.toggle('selected');n.setAttribute('aria-pressed',String(n.classList.contains('selected')))});
const lo=document.getElementById('price-min'),hi=document.getElementById('price-max');
function filterBooks(){let min=Math.min(+lo.value,+hi.value),max=Math.max(+lo.value,+hi.value);document.getElementById('price-output').textContent='NT$ '+min.toLocaleString()+' – '+max.toLocaleString();let selected=[...document.querySelectorAll('.edition-check input:checked')].map(n=>n.dataset.edition);let count=0;document.querySelectorAll('#search [data-book-price]').forEach(n=>{let show=+n.dataset.bookPrice>=min&&+n.dataset.bookPrice<=max&&selected.includes(n.dataset.bookEdition);n.style.display=show?'flex':'none';if(show)count++});let heading=[...document.querySelectorAll('#search .text')].find(n=>n.textContent.includes('books found'));if(heading)heading.textContent=count+' books found';}
lo.oninput=hi.oninput=filterBooks;document.querySelectorAll('.edition-check input').forEach(n=>n.onchange=filterBooks);
let reset=[...document.querySelectorAll('#search .text')].find(n=>n.textContent==='Reset');if(reset){reset.style.cursor='pointer';reset.onclick=()=>{lo.value=0;hi.value=1000;document.querySelectorAll('.edition-check input').forEach(n=>n.checked=['latest','earlier'].includes(n.dataset.edition));filterBooks()}}
let activeListing='product';const listings={'product-calculus':['Business Calculus','14th edition · English','NT$ 300','Business · Calculus','A well-kept course book with a few pencil notes. No missing pages or loose binding.','#394F8F','Doris Huang','DH'],'product-accounting':['Financial Accounting with IFRS','4th edition · English','NT$ 900','Accounting · Financial Accounting','A good study copy with light highlights. All chapters and practice questions are included.','#699DB7','Doris Huang','DH'],'product-economics-980':['Foundation of Economics','8th edition · English','NT$ 980','ECON · Intro to Economics','A good study copy with light highlights. No missing pages or loose binding.','#08646A','Alex Chen','AC'],'product':['Foundation of Economics','8th edition · English','NT$ 1,000','ECON · Intro to Economics','Clean pages with light pencil notes in the first two chapters. No missing pages.','#08646A','Doris Huang','DH']};
function showListing(key){activeListing=key;let d=listings[key];let p=document.getElementById('product');let texts=p.querySelectorAll('.text');texts.forEach(t=>{if(t.dataset.role==='title'||t.textContent===listings.product[0]||Object.values(listings).some(v=>v[0]===t.textContent)){t.textContent=d[0];t.dataset.role='title'}else if(t.dataset.role==='edition'||t.textContent===listings.product[1]){t.textContent=d[1];t.dataset.role='edition'}else if(t.dataset.role==='price'||t.textContent===listings.product[2]){t.textContent=d[2];t.dataset.role='price'}else if(t.dataset.role==='condition'||t.textContent==='Very good'){t.textContent=key==='product'?'Very good':'Good';t.dataset.role='condition'}else if(t.dataset.role==='course'||t.textContent===listings.product[3]){t.textContent=d[3];t.dataset.role='course'}else if(t.dataset.role==='description'||t.textContent===listings.product[4]){t.textContent=d[4];t.dataset.role='description'}});p.querySelectorAll('.text').forEach(t=>{if(t.dataset.role==='seller'||t.textContent.includes(' · Student verified')){t.textContent=d[6]+' · Student verified';t.dataset.role='seller'}if(t.dataset.role==='avatar'||t.textContent==='DH'){t.textContent=d[7];t.dataset.role='avatar'}});p.querySelector('.book').style.backgroundColor=d[5];p.querySelector('.book span').textContent=d[0];const action=p.querySelector('[data-name="Product actions"] [data-name="Button / Primary"] .text');if(action)action.textContent=d[6]==='Doris Huang'?'View buyer chat':'Chat with seller';document.body.classList.remove('fit');p.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});};document.querySelectorAll('#search [data-book-price],[data-demo-listing]').forEach(n=>n.onclick=()=>showListing(n.dataset.link));
const applyFilter=[...document.querySelectorAll('#search .text')].find(n=>n.textContent==='Apply filters');if(applyFilter)applyFilter.parentElement.onclick=filterBooks;
const chatStates={chat:['Wayne Huang','Selling','product'],'chat-accounting':['Princess Chen','Selling','product-accounting'],'chat-calculus':['Ling Kwong','Selling','product-calculus'],'chat-economics-980':['Alex Chen','Buying','product-economics-980']};
function showChat(key){if(!chatStates[key]){document.getElementById(key)?.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});return;}const [name,role,listing]=chatStates[key];activeListing=listing;const d=listings[listing],p=document.getElementById('chat');const identity=p.querySelector('[data-name="Seller identity"]');identity.children[0].textContent=name;identity.children[1].textContent=role+' · '+(role==='Selling'?'Buyer':'Seller')+' · NCCU verified';const info=p.querySelector('[data-name="Linked book info"]');info.children[0].textContent=d[0];info.children[1].textContent=d[2]+' · Available';p.querySelector('.book').style.backgroundColor=d[5];p.querySelector('.book span').textContent=d[0];p.querySelectorAll('[data-name="Buyer message"],[data-name="Seller message"]').forEach(row=>{const mine=(row.dataset.name==='Seller message')===(role==='Selling');row.style.justifyContent=mine?'flex-end':'flex-start';row.children[0].style.background=mine?'#9B673F':'#F8E9DA';row.querySelector('.text').style.color=mine?'#FFFFFF':'#6D472A';});p.querySelectorAll('.text').forEach(t=>{if(t.textContent.includes('works for me.'))t.textContent=t.textContent.replace(/NT[$] [0-9,]+/,d[2]);if(t.textContent.startsWith('Confirm the details with your'))t.textContent='Confirm the details with your '+(role==='Selling'?'buyer.':'seller.');});document.body.classList.remove('fit');p.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});}
const contact=[...document.querySelectorAll('#product .text')].find(n=>n.textContent==='Chat with seller');if(contact)contact.parentElement.onclick=()=>showChat(activeListing==='product'?'chat':'chat-'+activeListing.slice(8));
document.querySelector('#chat [data-icon="back"]').onclick=()=>document.getElementById('inbox').scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});
document.querySelector('#chat [data-name="Linked book"]').onclick=()=>showListing(activeListing);
document.querySelectorAll('[data-name^="Conversation / "]').forEach(n=>n.onclick=()=>showChat(n.dataset.link));
document.querySelectorAll('#profile [data-link="product-accounting"],#published [data-link="product-accounting"]').forEach(n=>n.onclick=()=>showListing('product-accounting'));
</script></html>''')
(ROOT/'preview.html').write_text(preview)
(OUT/'manifest.json').write_text(json.dumps({'name':'ReBook NCCU · Extend homepage','api':'1.0.0','main':'code.js','ui':'ui.html','editorType':['figma'],'documentAccess':'dynamic-page','networkAccess':{'allowedDomains':['none']}},indent=2))
(OUT/'ui.html').write_text('''<style>body{font:13px/1.6 Inter,system-ui;padding:18px;color:#6D472A;background:#FFF8F0}h2{color:#9B673F}button{background:#9B673F;color:white;padding:12px 18px;border:0;border-radius:5px;width:100%;cursor:pointer}small{color:#9A8C80}#status{white-space:pre-wrap}</style><h2>ReBook NCCU</h2><p><strong>本次更新：Doris 賣家視角＋買家展示頁</strong></p><p>延用目前首頁的色彩、Inter 字體與書封，補齊可編輯畫面與展示連線：</p><p>Sell 刊登 · Profile 個人頁 · Messages 聊天室列表 · 喜好點選變色</p><p><small>請在你的 Untitled 檔案執行。保留原首頁，新增畫面放在右側。保留已完成頁面，補齊缺少頁面；中斷的舊畫面會保留為備份。</small></p><button id="go">更新設計並連接流程</button><p id="status"></p><script>document.getElementById('go').onclick=()=>{document.getElementById('go').disabled=true;parent.postMessage({pluginMessage:{type:'build'}},'*')};onmessage=e=>{if(e.data.pluginMessage){document.getElementById('status').textContent=e.data.pluginMessage.status;if(e.data.pluginMessage.error)document.getElementById('go').disabled=false}}</script>''')
PLUGIN=r'''
const DATA=__DATA__;
figma.showUI(__html__,{width:360,height:395});
let busy=false;
figma.ui.onmessage=async msg=>{
 if(msg.type!=='build'||busy)return;busy=true;
 const made=[];
 try {
 const home=await figma.getNodeByIdAsync('1:2');
 if(!home||home.type!=='FRAME'||!home.findOne(n=>n.type==='TEXT'&&n.characters==='ReBook NCCU'))throw new Error('請在提供首頁的原始 Figma 檔案執行此外掛。');
 const page=home.parent;if(page.type!=='PAGE')throw new Error('首頁必須位於頁面最上層。');
 await figma.setCurrentPageAsync(page);
 const rootName='ReBook Extension / ';
 const existing=page.children.filter(n=>n.name.startsWith(rootName)&&n.type==='FRAME');
 for(const style of ['Regular','Medium','Semi Bold','Bold'])await figma.loadFontAsync({family:'Inter',style});
 const imageSources={};for(const id of ['7:304','7:307','7:310']){const n=await figma.getNodeByIdAsync(id);if(!n||!('fills'in n)||!n.fills.some(p=>p.type==='IMAGE'))throw new Error('找不到原首頁書封 '+id);imageSources[id]=n.fills;}
 const hex=h=>({r:parseInt(h.slice(1,3),16)/255,g:parseInt(h.slice(3,5),16)/255,b:parseInt(h.slice(5,7),16)/255});
 let collection=(await figma.variables.getLocalVariableCollectionsAsync()).find(c=>c.name==='ReBook / Homepage extension');if(!collection){collection=figma.variables.createVariableCollection('ReBook / Homepage extension');collection.renameMode(collection.modes[0].modeId,'Default');}
 const priorVars=(await figma.variables.getLocalVariablesAsync()).filter(v=>v.variableCollectionId===collection.id);
 const vars={};for(const [name,color]of Object.entries(DATA.colors)){let v=priorVars.find(v=>v.name==='color/'+name);if(!v){v=figma.variables.createVariable('color/'+name,collection,'COLOR');v.scopes=['FRAME_FILL','SHAPE_FILL','TEXT_FILL','STROKE_COLOR'];v.setValueForMode(collection.defaultModeId,hex(color));v.setVariableCodeSyntax('iOS','ReBookColor.'+name);}vars[name]=v;}
 for(const [name,val,scope]of [['radius/card',4,'CORNER_RADIUS'],['radius/button',6,'CORNER_RADIUS'],['space/default',12,'GAP']]){let v=priorVars.find(v=>v.name===name);if(!v){v=figma.variables.createVariable(name,collection,'FLOAT');v.scopes=[scope];v.setValueForMode(collection.defaultModeId,val);v.setVariableCodeSyntax('iOS',name.replace('/','.'));}vars[name]=v;}
 const paint=key=>[figma.variables.setBoundVariableForPaint({type:'SOLID',color:hex(DATA.colors[key])},'color',vars[key])];
 const textStyles={};const priorStyles=await figma.getLocalTextStylesAsync();
 const requiredText=new Map();function collectText(d){if(d.kind==='text')requiredText.set(d.size+'/'+d.weight,d);for(const c of d.children||[])collectText(c);}collectText(DATA.department);for(const d of DATA.buyerChatTemplate)collectText(d);for(const list of Object.values(DATA.sellerChatTemplates))for(const d of list)collectText(d);for(const d of Object.values(DATA.components))collectText(d);for(const s of DATA.screens)for(const d of s.children)collectText(d);
 for(const [key,d]of requiredText){let st=priorStyles.find(st=>st.name==='ReBook/'+key);if(!st){st=figma.createTextStyle();st.name='ReBook/'+key;st.fontName={family:'Inter',style:d.weight};st.fontSize=d.size;st.lineHeight={unit:'PERCENT',value:135};}textStyles[key]=st;}
 const cm={};let comps=page.children.find(n=>n.type==='FRAME'&&n.name==='ReBook / Extension components');if(!comps){comps=figma.createFrame();page.appendChild(comps);comps.name='ReBook / Extension components';comps.x=home.x+550;comps.y=home.y+1020;comps.resize(460,1100);comps.fills=[];made.push(comps);}
 async function build(d,parent,asComponent=false){
 let n;
 if(d.kind==='department'){
 n=departmentVariants[0].createInstance();parent.appendChild(n);
 }else if(d.kind==='preference'){
 n=preferenceVariants[d.selected?1:0].createInstance();parent.appendChild(n);const prop=Object.keys(n.componentProperties).find(k=>k.split('#')[0]==='Label');n.setProperties({[prop]:d.label});
 }else if(d.kind==='checkbox'){
 n=filterComponents.checkbox[d.checked?1:0].createInstance();parent.appendChild(n);n.resize(d.w,d.h);const prop=Object.keys(n.componentProperties).find(k=>k.split('#')[0]==='Label');n.setProperties({[prop]:d.label});
 }else if(d.kind==='range'){
 n=filterComponents.range[0].createInstance();parent.appendChild(n);
 }else if(d.kind==='instance'){
 n=cm[d.component].createInstance();parent.appendChild(n);if(d.w)n.resize(d.w,n.height);
 const props={};for(const [key,value]of Object.entries(d.overrides||{})){if(key==='Image'){const im=n.findOne(c=>c.name==='Book cover');if(im)im.fills=imageSources[value];continue;}const prop=Object.keys(n.componentProperties).find(p=>p.split('#')[0]===key);if(prop)props[prop]=value;}n.setProperties(props);
 }else if(d.kind==='text'){
 n=figma.createText();parent.appendChild(n);n.fontName={family:'Inter',style:d.weight};n.fontSize=d.size;n.lineHeight={unit:'PERCENT',value:135};n.characters=d.text;n.fills=paint(d.color);await n.setTextStyleIdAsync(textStyles[d.size+'/'+d.weight].id);if(d.w){n.textAutoResize='HEIGHT';n.resize(d.w,n.height);}if(d.textAlign)n.textAlignHorizontal=d.textAlign;
 }else if(d.kind==='icon'){
 n=figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg" width="'+d.w+'" height="'+d.h+'" viewBox="0 0 24 24" fill="none" stroke="'+DATA.colors[d.color]+'" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+DATA.icons[d.name]+'</svg>');parent.appendChild(n);
 }else if(d.kind==='image'){
 n=figma.createRectangle();parent.appendChild(n);n.resize(d.w,d.h);n.fills=imageSources[d.source];
 }else{
 n=asComponent?figma.createComponent():figma.createFrame();parent.appendChild(n);n.layoutMode=d.dir||'VERTICAL';n.resize(d.w,d.h||10);n.primaryAxisSizingMode=d.dir==='HORIZONTAL'?'FIXED':(d.h?'FIXED':'AUTO');n.counterAxisSizingMode=d.dir==='HORIZONTAL'&&!d.h?'AUTO':'FIXED';n.itemSpacing=d.gap||0;n.paddingTop=n.paddingBottom=n.paddingLeft=n.paddingRight=d.pad||0;n.fills=d.bg?paint(d.bg):[];n.cornerRadius=d.radius||0;n.primaryAxisAlignItems=d.justify||'MIN';n.counterAxisAlignItems=d.align||'MIN';if(d.gap===12)n.setBoundVariable('itemSpacing',vars['space/default']);if(d.radius===4)n.setBoundVariable('cornerRadius',vars['radius/card']);if(d.radius===6)n.setBoundVariable('cornerRadius',vars['radius/button']);if(d.scroll){n.clipsContent=true;n.overflowDirection='VERTICAL';}
 if(d.borderTop){const line=figma.createRectangle();n.appendChild(line);line.layoutPositioning='ABSOLUTE';line.resize(d.w,1);line.x=0;line.y=0;line.fills=paint('line');line.name='Top divider';}
 for(const child of d.children||[])await build(child,n);
 }
 n.name=d.name||d.component||d.kind;if(d.x!==undefined)n.x=d.x;if(d.y!==undefined)n.y=d.y;if(d.link)links.push([n,d.link]);return n;
 }
 const links=[];
 let cy=0;for(const [name,definition]of Object.entries(DATA.components)){let c=comps.children.find(n=>n.type==='COMPONENT'&&n.name===name);if(!c){c=await build(definition,comps,true);c.x=0;c.y=cy;c.name=name;c.description='Matches the original ReBook NCCU homepage; editable text properties and bound brand colors.';for(const t of c.findAllWithCriteria({types:['TEXT']})){if(['Label','Title','Meta','Seller','Price'].includes(t.name)){const key=c.addComponentProperty(t.name,'TEXT',t.characters);t.componentPropertyReferences={characters:key};}}}cy=Math.max(cy,c.y+c.height+24);cm[name]=c;}
 comps.resize(460,cy+20);
 // Reusable interactive controls. Range dragging demonstrates three prototype ranges.
 const filterComponents={checkbox:[],range:[]};
 function simpleText(p,s,size=14,weight='Regular',color='ink',x=0,y=0){const t=figma.createText();p.appendChild(t);t.fontName={family:'Inter',style:weight};t.fontSize=size;t.lineHeight={unit:'PERCENT',value:135};t.characters=s;t.fills=paint(color);t.x=x;t.y=y;return t;}
 async function change(n,to,trigger='ON_CLICK'){await n.setReactionsAsync([{trigger:{type:trigger},actions:[{type:'NODE',destinationId:to.id,navigation:'CHANGE_TO',transition:{type:'DISSOLVE',duration:.15,easing:{type:'EASE_OUT'}}}]}]);}
 let checkSet=comps.children.find(n=>n.type==='COMPONENT_SET'&&n.name==='Filter / Checkbox');
 if(!checkSet){const variants=[];for(let i=0;i<2;i++){const c=figma.createComponent();comps.appendChild(c);c.name='Checked='+(i?'True':'False');c.resize(155,36);c.fills=[];const svg=figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="3" fill="'+DATA.colors[i?'brand':'white']+'" stroke="'+DATA.colors.brand+'" stroke-width="1.5"/>'+(i?'<path d="m6 12 4 4 8-9" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/>':'')+'</svg>');c.appendChild(svg);svg.y=7;const label=simpleText(c,'Latest edition',13,'Regular','ink',30,9);label.name='Label';variants.push(c);}checkSet=figma.combineAsVariants(variants,comps);checkSet.name='Filter / Checkbox';checkSet.x=0;checkSet.y=cy;checkSet.resize(340,80);variants.forEach((c,i)=>{c.x=10+i*165;c.y=10;});const prop=checkSet.addComponentProperty('Label','TEXT','Latest edition');for(const c of variants)c.findOne(n=>n.type==='TEXT').componentPropertyReferences={characters:prop};await change(variants[0],variants[1]);await change(variants[1],variants[0]);}
 filterComponents.checkbox=[checkSet.children.find(c=>c.name==='Checked=False'),checkSet.children.find(c=>c.name==='Checked=True')];cy=Math.max(cy,checkSet.y+100);
 let rangeSet=comps.children.find(n=>n.type==='COMPONENT_SET'&&n.name==='Filter / Price range');
 if(!rangeSet){const variants=[];for(const [i,r]of [[0,1000,14,163],[300,1000,59,163],[0,2000,14,312]].entries()){const c=figma.createComponent();comps.appendChild(c);c.name='Range='+r[0]+'-'+r[1];c.resize(326,87);c.fills=[];simpleText(c,'Price range',14,'Semi Bold');simpleText(c,'NT$ '+r[0]+' – '+r[1].toLocaleString(),13,'Semi Bold','brand',190,0);for(const [x,w,color]of [[14,298,'line'],[r[2],r[3]-r[2],'brand']]){const rail=figma.createRectangle();c.appendChild(rail);rail.resize(w,4);rail.x=x;rail.y=47;rail.fills=paint(color);rail.cornerRadius=2;}for(const [j,x]of [r[2],r[3]].entries()){const hit=figma.createFrame();c.appendChild(hit);hit.name=j?'Maximum handle':'Minimum handle';hit.resize(32,36);hit.x=x-16;hit.y=31;hit.fills=[];const thumb=figma.createEllipse();hit.appendChild(thumb);thumb.resize(22,22);thumb.x=5;thumb.y=7;thumb.fills=paint('white');thumb.strokes=paint('brand');thumb.strokeWeight=2;}simpleText(c,'NT$ 0',11,'Regular','muted',0,68);simpleText(c,'NT$ 2,000',11,'Regular','muted',263,68);variants.push(c);}rangeSet=figma.combineAsVariants(variants,comps);rangeSet.name='Filter / Price range';rangeSet.x=0;rangeSet.y=cy;rangeSet.resize(350,320);for(const [i,c]of variants.entries()){c.x=10;c.y=10+i*100;await change(c.findOne(n=>n.name==='Minimum handle'),variants[i===1?0:1],'ON_DRAG');await change(c.findOne(n=>n.name==='Maximum handle'),variants[i===2?0:2],'ON_DRAG');}}
 filterComponents.range=[rangeSet.children.find(c=>c.name==='Range=0-1000')];cy=Math.max(cy,rangeSet.y+rangeSet.height+20);comps.resize(460,cy);
 // Interactive interest chips retain each label while changing selected state.
 let preferenceSet=comps.children.find(n=>n.type==='COMPONENT_SET'&&n.name==='Preference / Toggle');
 if(!preferenceSet){const states=[];for(let i=0;i<2;i++){const c=figma.createComponent();comps.appendChild(c);c.name='Selected='+(i?'True':'False');c.layoutMode='VERTICAL';c.resize(106,44);c.primaryAxisSizingMode='FIXED';c.counterAxisSizingMode='FIXED';c.primaryAxisAlignItems='CENTER';c.counterAxisAlignItems='CENTER';c.fills=paint(i?'brand':'card');c.cornerRadius=4;const t=simpleText(c,'Required',12,'Medium',i?'white':'ink');t.name='Label';states.push(c);}preferenceSet=figma.combineAsVariants(states,comps);preferenceSet.name='Preference / Toggle';preferenceSet.x=0;preferenceSet.y=cy;states.forEach((c,i)=>{c.x=10+120*i;c.y=10;});const prop=preferenceSet.addComponentProperty('Label','TEXT','Required');for(const c of states)c.findOne(n=>n.type==='TEXT').componentPropertyReferences={characters:prop};await change(states[0],states[1]);await change(states[1],states[0]);}
 const preferenceVariants=[preferenceSet.children.find(n=>n.name==='Selected=False'),preferenceSet.children.find(n=>n.name==='Selected=True')];cy=Math.max(cy,preferenceSet.y+80);comps.resize(460,cy);
 // The whole department picker changes state, so exactly one department stays selected.
 let departmentSet=comps.children.find(n=>n.type==='COMPONENT_SET'&&n.name==='Preference / Department');
 const departmentLabels=['MIS','STAT','PSY','ECON','Accounting','Other'];
 if(!departmentSet){const states=[];for(const label of departmentLabels){const d=JSON.parse(JSON.stringify(DATA.department));for(const row of d.children)for(const child of row.children||[]){if(child.kind==='instance')child.component='Chip / '+(child.overrides.Label===label?'Selected':'Default');}const c=await build(d,comps,true);c.name='Department='+label;states.push(c);}departmentSet=figma.combineAsVariants(states,comps);departmentSet.name='Preference / Department';departmentSet.x=0;departmentSet.y=cy;for(const [i,c]of states.entries()){c.x=10;c.y=10+i*150;for(const label of departmentLabels){const t=c.findOne(n=>n.type==='TEXT'&&n.characters===label);if(t)await change(t.parent,states[departmentLabels.indexOf(label)]);}}}
 const departmentVariants=departmentLabels.map(label=>departmentSet.children.find(n=>n.name==='Department='+label));cy=Math.max(cy,departmentSet.y+920);comps.resize(460,cy);
 const screens={home};const firstExisting=DATA.screens.map((s,i)=>({f:existing.find(n=>n.name===rootName+s.name),i})).find(v=>v.f);const xStart=firstExisting?firstExisting.f.x-firstExisting.i*490:Math.max(...page.children.filter(n=>n!==comps).map(n=>n.x+n.width))+150;
 const retained=[],repaired=[],added=[];
 // Older imports have no completion marker. Check the final visible content and root structure.
 const endText={signup:'Verify & continue',preferences:'Explore books',search:'2 books found',product:'View buyer chat',chat:'Write a message…',sell:'Publish listing',profile:'My profile',inbox:'Messages',published:'Your book is listed!','inbox-buying':'Messages','inbox-selling':'Messages','product-buying-accounting':'Chat with seller','product-buying-calculus':'Chat with seller','chat-buying-accounting':'Write a message…','chat-buying-calculus':'Write a message…'};
 function matchesCurrentLayout(key,f){
 if(key==='preferences')return f.findAll(n=>n.type==='INSTANCE'&&n.name.startsWith('Preference / ')).length===6&&!!f.findOne(n=>n.name==='Department selector');
 if(key==='signup')return !!f.findOne(n=>n.type==='TEXT'&&n.characters==='Welcome to\nReBook NCCU'&&n.fontSize===32);
 if(key==='search')return !!f.findOne(n=>n.type==='INSTANCE'&&n.name==='Price range')&&!!f.findOne(n=>n.name==='Edition selection')&&!!f.findOne(n=>n.name==='Scrollable results');
 if(key.startsWith('inbox'))return !!f.findOne(n=>n.name==='Conversation list'&&n.height===432)&&!!f.findOne(n=>n.name==='Inbox filter / Selling')&&!!f.findOne(n=>n.type==='TEXT'&&n.characters===(key==='inbox-buying'?'Emily Lin':'Wayne Huang'));
 if(key==='chat')return !!f.findOne(n=>n.type==='TEXT'&&n.characters==='Wayne Huang')&&f.children.some(n=>n.name==='Message composer'&&Math.abs(n.y-799)<1);
 if(key==='product')return !!f.findOne(n=>n.name==='Edition and price / stacked')&&!!f.findOne(n=>n.type==='FRAME'&&n.name==='Book details'&&n.children.every(c=>Math.abs(c.width-326)<1))&&!!f.findOne(n=>n.type==='TEXT'&&n.characters==='Doris Huang · Student verified')&&!!f.findOne(n=>n.type==='TEXT'&&n.name==='Product edition')&&!!f.findOne(n=>n.type==='TEXT'&&n.name==='Product description'&&n.fontSize===16)&&f.children.some(n=>n.name==='Product actions'&&Math.abs(n.y-738)<1);
 return true;
 }
 for(const [i,s]of DATA.screens.entries()){
 let old=existing.find(n=>n.name===rootName+s.name);const complete=old&&old.children.length===s.children.length&&old.findOne(n=>n.type==='TEXT'&&n.characters===endText[s.key])&&matchesCurrentLayout(s.key,old);
 if(complete){screens[s.key]=old;retained.push(s.name);continue;}
 let f=figma.createFrame();page.appendChild(f);f.name='ReBook Extension building / '+s.name;f.resize(402,874);f.x=old?old.x:xStart+i*490;f.y=old?old.y:home.y;f.fills=paint('white');f.clipsContent=true;
 try{for(const d of s.children)await build(d,f);}catch(error){f.remove();throw new Error(s.name+'：'+error.message);}
 // Preserve an incomplete old frame in a clearly named backup before replacing it.
 if(old){const backup=old.clone();backup.name='ReBook Extension backup / '+s.name+' / '+backup.id;backup.y=home.y+2300;for(const child of [...old.children])child.remove();for(const child of [...f.children])old.appendChild(child);f.remove();f=old;repaired.push(s.name);}else added.push(s.name);
 f.name=rootName+s.name;made.push(f);screens[s.key]=f;
 let label=page.children.find(n=>n.type==='TEXT'&&n.characters===s.name&&Math.abs(n.x-f.x)<2);if(!label){label=figma.createText();page.appendChild(label);label.fontName={family:'Inter',style:'Semi Bold'};label.fontSize=14;label.characters=s.name;label.fills=paint('brand');label.x=f.x;label.y=f.y-40;made.push(label);}
 }
 // Wire preserved screens as well as newly created screens.
 for(const [key,names]of Object.entries({signup:{'Button / Primary':'preferences'},preferences:{'Button / Primary':'home'},product:{'Button / Primary':'chat'}}))for(const [name,to]of Object.entries(names)){const n=screens[key].findOne(n=>n.type==='INSTANCE'&&n.name===name);if(n)links.push([n,to]);}
 for(const key of ['search','chat']){for(const [name,to]of [['Tab / Home','home'],['Tab / Search','search'],['Tab / Chat','inbox'],['Tab / Sell','sell'],['Tab / Profile','profile'],['Linked book','product']]){const n=screens[key].findOne(n=>n.name===name);if(n)links.push([n,to]);}}
 // Each result and original homepage book opens the matching product variation.
 const legacyNames=[];for(const name of legacyNames){const n=page.children.find(n=>n.name===name);if(n){n.name='ReBook archived / '+name;n.y=home.y+3400;}}
 const variants=[['product-economics-980','Foundation of Economics','8th edition · English','NT$ 980','ECON · Intro to Economics','A good study copy with light highlights. No missing pages or loose binding.','7:304','Alex Chen','AC'],['product-accounting','Financial Accounting with IFRS','4th edition · English','NT$ 900','Accounting · Financial Accounting','A good study copy with light highlights. All chapters and practice questions are included.','7:307','Doris Huang','DH'],['product-calculus','Business Calculus','14th edition · English','NT$ 300','Business · Calculus','A well-kept course book with a few pencil notes. No missing pages or loose binding.','7:310','Doris Huang','DH']];
 for(const [i,v]of variants.entries()){const prior=page.children.find(n=>n.name==='ReBook Product variant / '+v[0]);const clone=screens.product.clone();clone.name='ReBook Product variant / '+v[0];clone.x=xStart+(i+DATA.screens.length)*490;clone.y=home.y;const fields={'Product condition':'Good','Product title':v[1],'Product edition':v[2],'Product price':v[3],'Product course':v[4],'Product description':v[5]};for(const [name,value]of Object.entries(fields)){const t=clone.findOne(n=>n.type==='TEXT'&&n.name===name);t.characters=value;}clone.findOne(n=>n.name==='Book cover').fills=imageSources[v[6]];for(const t of clone.findAllWithCriteria({types:['TEXT']})){if(t.characters==='Doris Huang · Student verified')t.characters=v[7]+' · Student verified';else if(t.characters==='Doris Huang')t.characters=v[7];else if(t.characters==='DH')t.characters=v[8];}if(prior){for(const c of [...prior.children])c.remove();for(const c of [...clone.children])prior.appendChild(c);prior.x=clone.x;prior.y=clone.y;clone.remove();screens[v[0]]=prior;}else screens[v[0]]=clone;const contact=screens[v[0]].findOne(n=>n.type==='INSTANCE'&&n.name==='Button / Primary');if(contact){const label=contact.findOne(n=>n.type==='TEXT'&&n.name==='Label');if(label)label.characters=v[7]==='Doris Huang'?'View buyer chat':'Chat with seller';links.push([contact,'chat']);}const back=screens[v[0]].findOne(n=>n.name==='back');if(back)links.push([back,v[0]==='product-economics-980'?'search':'home']);}
 for(const [i,v]of variants.entries()){const key='chat-'+v[0].slice('product-'.length);const prior=page.children.find(n=>n.name==='ReBook Chat variant / '+key);const clone=figma.createFrame();page.appendChild(clone);clone.resize(402,874);clone.fills=paint('white');clone.clipsContent=true;for(const d of (DATA.sellerChatTemplates[key]||DATA.buyerChatTemplate))await build(d,clone);clone.name='ReBook Chat variant / '+key;clone.x=xStart+(i+DATA.screens.length+variants.length)*490;clone.y=home.y;for(const t of clone.findAllWithCriteria({types:['TEXT']})){if(t.characters==='✓ NCCU student verified')t.characters='Buying · Seller · NCCU verified';else if(t.characters==='Foundation of Economics')t.characters=v[1];else if(t.characters==='NT$ 1,000 · Available')t.characters=v[3]+' · Available';else if(t.characters.includes('NT$ 1,000 works'))t.characters=t.characters.replace('NT$ 1,000',v[3]);}clone.findOne(n=>n.name==='Book cover').fills=imageSources[v[6]];for(const t of clone.findAllWithCriteria({types:['TEXT']})){if(t.characters==='Doris Huang · Student verified')t.characters=v[7]+' · Student verified';else if(t.characters==='Doris Huang')t.characters=v[7];else if(t.characters==='DH')t.characters=v[8];}if(prior){for(const c of [...prior.children])c.remove();for(const c of [...clone.children])prior.appendChild(c);prior.x=clone.x;prior.y=clone.y;clone.remove();screens[key]=prior;}else screens[key]=clone;links.push([screens[key].findOne(n=>n.name==='Linked book'),v[0]]);links.push([screens[key].findOne(n=>n.name==='back'),v[0]]);links.push([screens[v[0]].findOne(n=>n.type==='INSTANCE'&&n.name==='Button / Primary'),key]);}
 // Rewire new destinations even when a screen was retained on a later run.
 for(const f of [screens.inbox,screens['inbox-buying'],screens['inbox-selling'],screens.profile,screens.sell,screens.published]){for(const n of f.findAll(x=>x.name.startsWith('Conversation / ')))links.push([n,n.name.slice('Conversation / '.length)]);}
 for(const [frame,name,target]of [[screens.profile,'Edit preferences','preferences'],[screens.profile,'My messages','inbox'],[screens.profile,'Saved books','search'],[screens.profile,'My listings title','sell']]){const n=frame.findOne(n=>n.name===name);if(n)links.push([n,target]);}
 const myBook=screens.profile.findOne(n=>n.name==='Book / Seller listing');if(myBook)links.push([myBook,'product-accounting']);
 for(const [frame,label,target]of [[screens.sell,'Publish listing','published'],[screens.published,'View listing','product-accounting'],[screens.published,'Back to my profile','profile']]){const t=frame.findOne(n=>n.type==='TEXT'&&n.characters===label);if(t)links.push([t.parent,target]);}
 for(const key of ['chat','chat-economics-980','chat-accounting','chat-calculus']){const back=screens[key].findOne(n=>n.name==='back');if(back)links.push([back,'inbox']);}
 for(const f of [screens.inbox,screens['inbox-buying'],screens['inbox-selling']])for(const [label,key]of [['All chats','inbox'],['Buying','inbox-buying'],['Selling','inbox-selling']]){const n=f.findOne(n=>n.name==='Inbox filter / '+label);if(n)links.push([n,key]);}
 for(const suffix of ['accounting','calculus']){const product=screens['product-buying-'+suffix],chat=screens['chat-buying-'+suffix];const contact=product.findOne(n=>n.type==='TEXT'&&n.characters==='Chat with seller');links.push([contact.parent,'chat-buying-'+suffix]);links.push([chat.findOne(n=>n.name==='Linked book'),'product-buying-'+suffix]);links.push([chat.findOne(n=>n.name==='back'),'inbox-buying']);links.push([product.findOne(n=>n.name==='back'),'inbox-buying']);}
 const resultNodes=screens.search.findAllWithCriteria({types:['INSTANCE']}).filter(n=>n.name==='Book / Seller listing');for(const [i,n]of resultNodes.entries())links.push([n,['product','product-economics-980'][i]]);
 const apply=screens.search.findOne(n=>n.name==='Apply filters');if(apply){await apply.setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',destinationId:screens.search.findOne(n=>n.name==='Scrollable results').id,navigation:'SCROLL_TO',transition:null}]}]);}
 // Reuse the Home-active navigation from the product page on the original homepage.
 // Replace only our named bar so rerunning never duplicates it or changes book content.
 const homeBarSource=screens.product.findOne(n=>n.name==='Bottom navigation');
 if(!homeBarSource)throw new Error('找不到底部導覽列，請重新匯入新版外掛。');
 const oldHomeBar=home.children.find(n=>n.name==='Bottom navigation');
 const homeBar=homeBarSource.clone();home.appendChild(homeBar);homeBar.x=0;homeBar.y=811;homeBar.resize(402,63);
 const activeHomeTab=homeBar.findOne(n=>n.name==='Tab / Home');if(activeHomeTab)await activeHomeTab.setReactionsAsync([]);
 if(oldHomeBar)oldHomeBar.remove();
 for(const name of ['Search tab','Chat tab']){const old=home.children.find(n=>n.name==='ReBook Extension hotspot / '+name);if(old)old.remove();}
 // Connect only different top-level screen frames; no self-navigation.
 async function connect(node,key){const dest=screens[key];if(!dest)return;await node.setReactionsAsync([{trigger:{type:'ON_CLICK'},actions:[{type:'NODE',destinationId:dest.id,navigation:'NAVIGATE',transition:{type:'DISSOLVE',duration:.2,easing:{type:'EASE_OUT'}}}]}]);}
 for(const f of Object.values(screens)){for(const [name,to]of [['Tab / Home','home'],['Tab / Search','search'],['Tab / Chat','inbox'],['Tab / Sell','sell'],['Tab / Profile','profile']]){const n=f.findOne(x=>x.name===name);if(n&&f!==screens[to])links.push([n,to]);}}
 for(const [node,key]of links){let top=node;while(top.parent&&top.parent.type!=='PAGE')top=top.parent;if(top!==screens[key])await connect(node,key);}
 for(const key of ['search','product','chat']){const back=screens[key].findOne(n=>n.name==='back');if(back)await connect(back,{search:'home',product:'search',chat:'inbox'}[key]);}
 // Transparent hotspots preserve the original homepage appearance.
 for(const [name,x,y,w,h,key]of [['Search',22,103,355,38,'search'],['Economics book',32,499,336,90,'product'],['Accounting book',32,604,336,90,'product-accounting'],['Calculus book',32,709,336,90,'product-calculus']]){let hotspot=home.children.find(n=>n.name==='ReBook Extension hotspot / '+name);if(!hotspot){hotspot=figma.createRectangle();home.appendChild(hotspot);hotspot.name='ReBook Extension hotspot / '+name;hotspot.x=x;hotspot.y=y;hotspot.resize(w,h);hotspot.fills=[{type:'SOLID',color:{r:1,g:1,b:1},opacity:0}];}await connect(hotspot,key);}
 // Figma requires unique starting-frame IDs, even when flow names differ.
 // Preserve an existing start point for this frame (including a user-renamed flow).
 const flow={nodeId:screens.signup.id,name:'ReBook / Student to seller'};
 const flowsByNode=new Map();for(const start of page.flowStartingPoints){if(!flowsByNode.has(start.nodeId))flowsByNode.set(start.nodeId,start);}
 if(!flowsByNode.has(flow.nodeId))flowsByNode.set(flow.nodeId,flow);
 page.flowStartingPoints=[...flowsByNode.values()];
 figma.currentPage.selection=DATA.screens.map(s=>screens[s.key]);figma.viewport.scrollAndZoomIntoView(figma.currentPage.selection);
 const bounds=DATA.screens.map(s=>{const f=screens[s.key];const content=f.children.find(n=>n.name==='Content');return s.name+': '+(content?Math.round(content.y+content.height):0)+' / 811 px';});
 figma.ui.postMessage({status:'完成！Doris 的賣家聊天室對象已改為 Wayne Huang、Princess Chen、Ling Kwong，右側訊息代表你。Buying 可展示 Alex Chen、Emily Lin、Kevin Wu 的商品與聊天；Selling 可查看三位買家。科系可單選切換；六個興趣選項可點選變色，再點取消。聊天室可點入不同賣家與書籍。首頁書籍、聯絡賣家、返回及底部導覽均已連接。\n兩筆 Economics 刊登保持不變；右側提供三個補充商品狀態及其專屬聊天。\n保留 '+retained.length+' 頁、更新 '+repaired.length+' 頁、新增 '+added.length+' 頁。\n更新前的畫面已移到下方備份。\n\n滑桿維持原樣：Figma 拖曳切換三組示範區間；HTML 預覽可連續拖動，非 Figma 連續滑桿。版本可勾選；篩選資料連動需於正式 App 實作。\n\n內容底部檢查：\n'+bounds.join('\n')});
 }catch(error){figma.ui.postMessage({status:'匯入未完成：'+error.message+'\n已完成頁面會保留；修正後可再次執行補齊，不必刪除原首頁或已完成頁面。',error:true});}finally{busy=false;}
};
'''
(OUT/'code.js').write_text(PLUGIN.replace('__DATA__',json.dumps(DATA,ensure_ascii=False,separators=(',',':'))))
(ROOT/'README.md').write_text('''# ReBook NCCU 首頁延伸設計

目前登入者為 Doris Huang。Selling 顯示買家 Wayne Huang、Princess Chen、Ling Kwong；Buying 顯示賣家 Alex Chen、Emily Lin、Kevin Wu。右側深棕訊息始終代表登入者。新增 Emily 會計學 NT$850、Kevin 微積分 NT$280 的商品與買家聊天頁。

本次加入 Sell 刊登、刊登完成、Profile 個人頁與 Messages 多聊天室列表。底部 Chat 開啟列表，再點進專屬對話；返回箭頭回到列表。科系可單選切換，興趣可多選變色。Figma 價格滑桿保留三組拖曳示範區間；HTML 預覽可連續調整。刊登資料為展示範例。

五頁依據原首頁的白底、奶茶棕、淺杏色卡片、Inter 字體與英文介面製作，尺寸皆為 402 × 874。原首頁保留不重繪。

## 預覽

開啟 `preview.html`，可切換總覽與原尺寸。書封在預覽以示意封面呈現；Figma 匯入時直接重用原首頁三張書封。

## 匯入到 Figma

1. 解壓縮 `rebook-figma-plugin.zip`。
2. 用 Figma 桌面版開啟原始檔案 `pDjASJ5azFIP9fjTTfk129`。
3. 選擇 Plugins → Development → Import plugin from manifest，選取資料夾中的 `manifest.json`。
4. 執行「ReBook NCCU · Extend homepage」，按「更新設計並連接流程」。

外掛新增註冊驗證、偏好、搜尋、商品與聊天五頁，放在原首頁右邊。文字、卡片、圖示與元件皆可編輯。原首頁只增加透明點擊區，不改動外觀。外掛不使用網路、不讀寫外部帳戶。

## 原型範圍

驗證 → 偏好 → 原首頁 → 搜尋 → 商品 → 聊天；底部 Home、Search、Chat 與返回按鈕連接主要頁面。Sell、Profile 未包含在原六頁範圍內。偏好切換、驗證碼、篩選與訊息輸入僅為畫面示意，未串接後端。原型按鈕不代表已完成學生驗證。

## 目前限制

Figma MCP 回報 Starter 工具呼叫額度用完，因此尚未透過外掛在實際 Figma 檔案執行及驗證；本地預覽與語法檢查已通過。修正版會從設計資料自動建立全部文字樣式，並支援保留完成頁面及修復中斷匯入。匯入檔請在上述原檔案執行，以使用既有書封與首頁節點。
''')
with (ROOT/'README.md').open('a') as f:
 f.write('''
## 2026-10-26 更新

本次補回會計學與微積分：微積分 Business Calculus 沿用原售價 NT$300，第14版、Doris Huang，可從首頁點入並聯絡賣家。首頁 Financial Accounting with IFRS 可點入專屬商品頁（第 4 版、NT$900、Doris Huang），點 Chat with seller 進入會計學聊天，再點書籍摘要返回商品。商品頁保留底部導覽。預覽上方另有「展示會計學商品頁」按鈕；Economics 的兩筆搜尋結果保持不變。

介面：所有商品頁新增 Home／Search／Sell／Chat／Profile 底部導覽，收藏與聯絡賣家維持在導覽列上方。訊息輸入列由 y=811 調到 y=799，向上微調 12px；兩位賣家的聊天狀態同步調整。

內容：搜尋結果為兩筆同版本的 Foundation of Economics，賣家分別為 Doris Huang（NT$1,000）與 Alex Chen（NT$980，示意姓名）。各自連結不同商品與聊天狀態。舊版其他書籍的延伸狀態保留為下方備份，原首頁內容不變。

版面修正：商品資訊卡的子列改為 326px，左右欄分別為 80px 與 234px，中間間距 12px。長課程名自動換行；版本與價格上下排列。所有有效商品頁和聊天頁的賣家改成 Doris Huang，頭像縮寫為 DH。

- 登入：Welcome to ReBook NCCU，保留簡潔信箱與六碼驗證。
- 搜尋：價格範圍、版本勾選、書況及可捲動的結果清單。
- 商品：版本、語言、裝訂、書況、課程與較大的介紹文字；操作列自底部往上移 73 px。
- 互動：三本書各自對應商品與聊天狀態；偏好與原聊天主頁保留。重新執行會更新三個指定畫面，保留原畫面 ID 與更新前備份。
- Figma 價格滑桿是三組可拖曳切換的原型狀態；版本核取方塊可切換，但 Figma 原型尚未將選項接到結果資料。本地預覽可連續拖曳價格並勾選版本篩選。
- 版本號、書況等新增內容為示範資料，正式上線應使用賣家實際填寫資訊。
- 已檢查本地版面、價格與版本篩選、書籍對應，並以模擬 API 執行首次匯入、重跑與中斷修復；尚未在實際 Figma 執行本次新版。
''')
with zipfile.ZipFile(ROOT/'rebook-figma-plugin.zip','w',zipfile.ZIP_DEFLATED)as z:
 for p in OUT.iterdir():z.write(p,'rebook-figma-plugin/'+p.name)
 z.write(ROOT/'README.md','README.md')
print('Generated design spec, preview and Figma plugin bundle.')

