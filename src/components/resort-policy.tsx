export default function ResortPolicy({ en = false }: { en?: boolean }) {
  return <div className="resort-policy">
    <h3>{en ? 'Children & extra guests' : 'Trẻ em & người ở thêm'}</h3>
    <p>{en ? 'Room & buffet supplement, including villas: ages 6–11: 400,000 VND/child/night; extra guests aged 12+: 600,000 VND/guest/night.' : 'Phụ thu phòng & buffet, áp dụng cả villa: 6–11 tuổi 400.000đ/trẻ/đêm; người ở thêm từ 12 tuổi 600.000đ/người/đêm.'}</p>
    <p>{en ? 'Tours: all children aged 0–4 join free, with no limit on the number of children; ages 5–8 pay 75%, ages 9+ pay 100% of the adult fare.' : 'Tour: tất cả trẻ 0–4 tuổi đều miễn phí vé tour, không giới hạn số trẻ; 5–8 tuổi tính 75%, từ 9 tuổi tính 100% giá người lớn.'}</p>
    <h3>{en ? 'Complimentary amenities' : 'Tiện ích miễn phí'}</h3>
    <ul>
      <li>{en ? 'Outdoor pool' : 'Bể bơi ngoài trời'}: 07:00–19:00.</li>
      <li>Kayak: 06:30–11:00 &amp; 14:00–17:00.</li>
      <li>{en ? 'Gym' : 'Phòng tập thể hình'}: 06:00–22:00.</li>
      <li>{en ? 'Bicycles: 08:00–19:00, first 30 minutes free' : 'Xe đạp: 08:00–19:00, miễn phí 30 phút đầu'}.</li>
    </ul>
    <h3>{en ? 'Paid services · Book through the registration form' : 'Dịch vụ tính phí · Đăng ký và thanh toán qua form'}</h3>
    <ul>
      <li>{en ? 'Mineral baths: 07:00–19:00. Adults 200,000 VND; children 90 cm–1.3 m tall 150,000 VND. Infants are not permitted in the mineral pools.' : 'Tắm khoáng: 07:00–19:00. Người lớn 200.000đ; trẻ cao 90 cm–1,3 m 150.000đ. Trẻ sơ sinh không được xuống bể tắm khoáng.'}</li>
      <li>{en ? 'Bicycles after the free first 30 minutes: 50,000 VND/30 minutes.' : 'Xe đạp sau 30 phút miễn phí: 50.000đ/30 phút.'}</li>
      <li>{en ? 'Single Go-Kart: 300,000 VND/30 minutes. Double Go-Kart: 400,000 VND/40 minutes.' : 'Go-Kart xe đơn: 300.000đ/30 phút. Xe đôi: 400.000đ/40 phút.'}</li>
    </ul>
  </div>;
}
