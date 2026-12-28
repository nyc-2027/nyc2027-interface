export type SponsorText = { vi:string; en:string };
export const sponsorContact = { name:'Nguyễn Hoàng Hiệp', phone:'0983 873 082', href:'tel:0983873082' };
export const sponsorProspectus = '/documents/nyc2027-sponsorship.pdf';
export const sponsorReference = 'https://www.facebook.com/share/p/1EQ81zFy38/';
export const sponsorTiers = [
  { id:'diamond',name:{vi:'Kim cương',en:'Diamond'},amount:50_000_000,tickets:3,highlights:[
    {vi:'Bài giới thiệu riêng',en:'Dedicated introduction post'},
    {vi:'Clip 30 giây trên fanpage, 60 giây tại sự kiện',en:'30-second fanpage clip and 60-second event screening'},
    {vi:'Logo ở vị trí ưu tiên cao nhất',en:'Highest-priority logo placement'},
    {vi:'01 gian hàng và ghế danh dự',en:'One booth and honorary seating'},
    {vi:'Tên và logo trong thông cáo báo chí của BTC',en:'Name and logo in the COC’s press release'},
  ]},
  { id:'gold',name:{vi:'Vàng',en:'Gold'},amount:30_000_000,tickets:2,highlights:[
    {vi:'Bài giới thiệu riêng',en:'Dedicated introduction post'},
    {vi:'Chiếu clip 30 giây tại sự kiện',en:'30-second event screening'},
    {vi:'Logo ở vị trí ưu tiên',en:'Priority logo placement'},
    {vi:'01 gian hàng và ghế danh dự',en:'One booth and honorary seating'},
    {vi:'Tên và logo trong thông cáo báo chí của BTC',en:'Name and logo in the COC’s press release'},
  ]},
  { id:'silver',name:{vi:'Bạc',en:'Silver'},amount:20_000_000,tickets:1,highlights:[
    {vi:'Bài giới thiệu chung hạng Bạc',en:'Shared Silver-tier introduction post'},
    {vi:'Cụm logo nhà tài trợ tại sự kiện',en:'Sponsor-group logo placement at the event'},
    {vi:'01 gian hàng',en:'One booth'},
    {vi:'Nhắc tên khai mạc, vinh danh và nhận hoa',en:'Opening acknowledgement, on-stage recognition and flowers'},
  ]},
  { id:'bronze',name:{vi:'Đồng',en:'Bronze'},amount:10_000_000,tickets:0,highlights:[
    {vi:'Bài giới thiệu chung hạng Đồng',en:'Shared Bronze-tier introduction post'},
    {vi:'Logo online trong nhóm tài trợ Đồng',en:'Online logo in the Bronze sponsor group'},
    {vi:'Logo trên bảng tri ân',en:'Logo on the appreciation board'},
    {vi:'Bài cảm ơn sau sự kiện',en:'Post-event thank-you post'},
  ]},
  { id:'partner',name:{vi:'Đồng hành',en:'Supporting partner'},amount:5_000_000,tickets:0,highlights:[
    {vi:'Logo nhóm đồng hành trên ấn phẩm online',en:'Supporting-partner group logo on online materials'},
    {vi:'Bài cảm ơn chung sau sự kiện',en:'Shared post-event thank-you post'},
  ]},
] as const;

type SponsorCell = boolean|SponsorText;
type SponsorBenefit = {label:SponsorText;values:readonly [SponsorCell,SponsorCell,SponsorCell,SponsorCell,SponsorCell]};
export const sponsorBenefitGroups:{id:string;title:SponsorText;description:SponsorText;rows:SponsorBenefit[]}[] = [
  {id:'online',title:{vi:'Truyền thông online',en:'Online visibility'},description:{vi:'Trên kênh JCI Vietnam, Chi hội và chương trình, trước và sau sự kiện.',en:'Across JCI Vietnam, chapter and event channels, before and after the event.'},rows:[
    {label:{vi:'Logo trên ấn phẩm online: KV, banner, bài đăng',en:'Logo on online materials: key visuals, banners and posts'},values:[{vi:'Lớn nhất',en:'Largest'},{vi:'Lớn',en:'Large'},{vi:'Vừa',en:'Medium'},{vi:'Nhóm tài trợ Đồng',en:'Bronze group'},{vi:'Nhóm đồng hành',en:'Partner group'}]},
    {label:{vi:'Bài giới thiệu trên kênh JCI Vietnam và Chi hội',en:'Introduction on JCI Vietnam and chapter channels'},values:[{vi:'01 bài riêng',en:'One dedicated post'},{vi:'01 bài riêng',en:'One dedicated post'},{vi:'Bài chung hạng Bạc',en:'Shared Silver post'},{vi:'Bài chung hạng Đồng',en:'Shared Bronze post'},false]},
    {label:{vi:'Đăng clip 30 giây trên fanpage, kênh chương trình',en:'30-second clip on the fanpage and event channels'},values:[true,false,false,false,false]},
    {label:{vi:'Tên và logo trong thông cáo báo chí sau sự kiện của BTC',en:'Name and logo in the COC’s post-event press release'},values:[true,true,false,false,false]},
    {label:{vi:'Bài cảm ơn chung các nhà tài trợ sau sự kiện',en:'Shared post-event sponsor thank-you post'},values:[true,true,true,true,true]},
    {label:{vi:'Báo cáo kết quả và bộ ảnh có thương hiệu trước 01/02/2027',en:'Results report and branded photo collection before 1 February 2027'},values:[true,true,true,true,true]},
  ]},
  {id:'onsite',title:{vi:'Hiện diện tại sự kiện',en:'At the event'},description:{vi:'Điều chỉnh theo giá trị, hình thức tài trợ và khả năng thực hiện, theo thỏa thuận tài trợ.',en:'Subject to sponsorship value, format and delivery capacity, as agreed in the sponsorship agreement.'},rows:[
    {label:{vi:'Logo trên ấn phẩm tại sự kiện, vị trí theo hạng',en:'Logo on event materials, positioned by tier'},values:[{vi:'Ưu tiên cao nhất',en:'Highest priority'},{vi:'Vị trí ưu tiên',en:'Priority placement'},{vi:'Cụm logo nhà tài trợ',en:'Sponsor logo group'},{vi:'Bảng tri ân',en:'Appreciation board'},false]},
    {label:{vi:'Chiếu clip trên màn LED lúc chờ, giờ dùng tiệc',en:'LED-screen clip during waiting periods and dining'},values:[{vi:'60 giây',en:'60 seconds'},{vi:'30 giây',en:'30 seconds'},false,false,false]},
    {label:{vi:'Gian hàng tại khu gian hàng ngày 16/01',en:'Exhibition booth on 16 January'},values:[{vi:'01 gian',en:'One booth'},{vi:'01 gian',en:'One booth'},{vi:'01 gian',en:'One booth'},false,false]},
    {label:{vi:'Vé tham dự JCI Vietnam Awards và Gala Night',en:'JCI Vietnam Awards and Gala Night tickets'},values:[{vi:'03 vé',en:'3 tickets'},{vi:'02 vé',en:'2 tickets'},{vi:'01 vé',en:'1 ticket'},false,false]},
    {label:{vi:'Ghế danh dự tại Awards và Gala',en:'Honorary seating at Awards and Gala'},values:[true,true,false,false,false]},
    {label:{vi:'Nhắc tên trong phần khai mạc',en:'Acknowledgement during the opening'},values:[true,true,true,false,false]},
    {label:{vi:'Đại diện lên sân khấu vinh danh, nhận hoa',en:'On-stage recognition and flowers for a representative'},values:[true,true,true,false,false]},
  ]},
];
