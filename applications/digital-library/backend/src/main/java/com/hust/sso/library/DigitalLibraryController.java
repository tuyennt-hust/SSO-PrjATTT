package com.hust.sso.library;

import com.hust.sso.core.security.LabRoleMapper;
import com.hust.sso.core.session.LabSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Digital Library catalog and RBAC-protected resource endpoints per {@code docs/API_CONTRACT.md}.
 */
@RestController
public class DigitalLibraryController {

  private static final List<Map<String, Object>> REFERENCES =
      List.of(
          Map.of(
              "id", "bk-stallings-sec",
              "title", "Cryptography and Network Security: Principles and Practice",
              "authors", "William Stallings",
              "publisherYear", "Pearson · 8th Ed.",
              "courseCode", "IT4015",
              "accessTier", "PUBLIC_CATALOG",
              "availabilityLabel", "Có bản đọc tại chỗ (Mô phỏng)"),
          Map.of(
              "id", "bk-kurose-net",
              "title", "Computer Networking: A Top-Down Approach",
              "authors", "James F. Kurose, Keith W. Ross",
              "publisherYear", "Pearson · 8th Ed.",
              "courseCode", "IT3080",
              "accessTier", "PUBLIC_CATALOG",
              "availabilityLabel", "Có bản đọc số (Mô phỏng)"),
          Map.of(
              "id", "bk-silberschatz-os",
              "title", "Operating System Concepts",
              "authors", "Abraham Silberschatz, Peter B. Galvin, Greg Gagne",
              "publisherYear", "Wiley · 10th Ed.",
              "courseCode", "IT3070",
              "accessTier", "PUBLIC_CATALOG",
              "availabilityLabel", "Có bản đọc tại chỗ (Mô phỏng)"),
          Map.of(
              "id", "bk-richer-oauth",
              "title", "OAuth 2 in Action",
              "authors", "Justin Richer, Antonio Sanso",
              "publisherYear", "Manning · 2017",
              "courseCode", "IT4240",
              "accessTier", "TEACHING_RESOURCE",
              "availabilityLabel", "Tài liệu giảng dạy (TEACHER/ADMIN)"),
          Map.of(
              "id", "bk-nist-800-63",
              "title", "NIST Special Publication 800-63B: Digital Identity Guidelines",
              "authors", "National Institute of Standards and Technology",
              "publisherYear", "NIST · Public Standard",
              "courseCode", "IT4015",
              "accessTier", "RESTRICTED_LAB",
              "availabilityLabel", "Hồ sơ lab hạn chế (ADMIN)"));

  private static final List<String> SUBJECTS = List.of("An toàn thông tin","Mạng máy tính",
      "Kỹ thuật phần mềm","Cơ sở dữ liệu","Hệ điều hành","Lập trình","Toán và ngôn ngữ");
  private static final List<String> CODES = List.of("IT4015","IT3080","IT4082","IT3090","IT3070","IT3100","JP3110");
  private static final List<String> TOPICS = List.of(
      "Xác thực đa yếu tố|Phân quyền theo vai trò|Danh tính số|Quản lý phiên|Đăng nhập một lần|Quyền riêng tư|Nhật ký truy cập",
      "Kiến trúc mạng|Giao thức truyền tải|Định tuyến|Mạng không dây|Độ trễ|Tên miền|Chất lượng dịch vụ",
      "Kỹ nghệ yêu cầu|Thiết kế mô-đun|Kiểm thử phần mềm|Quản lý phiên bản|Mẫu thiết kế|Đánh giá mã nguồn|Tích hợp liên tục|Kiến trúc dịch vụ",
      "Đại số quan hệ|Mô hình thực thể|Truy vấn dữ liệu|Chuẩn hóa|Giao dịch|Chỉ mục",
      "Tiến trình|Bộ nhớ ảo|Hệ thống tệp|Lập lịch|Đồng bộ hóa",
      "Lập trình Java|Cấu trúc dữ liệu|Thuật toán sắp xếp|Đệ quy|Đóng gói|Đa hình|Xử lý ngoại lệ|Kiểm thử đơn vị",
      "Xác suất|Đại số tuyến tính|Giải tích|Tiếng Anh học thuật|Tiếng Nhật chuyên ngành|Viết báo cáo");
  private static final Map<String,String> NOTES = Map.ofEntries(
      Map.entry("bk-stallings-sec","Một tệp sao lưu được mã hóa vẫn có thể bị mất. Phân biệt mục tiêu giữ bí mật và mục tiêu khôi phục dữ liệu."),
      Map.entry("bk-kurose-net","Khi mở trang có ba ảnh, trình duyệt có thể dùng lại kết nối. So sánh với chi phí thiết lập kết nối cho từng ảnh."),
      Map.entry("bk-silberschatz-os","Hai chương trình có thể đọc cùng một tệp nhưng giữ vị trí đọc riêng. Mô tả trạng thái mà hệ điều hành cần quản lý."),
      Map.entry("bk-richer-oauth","Ứng dụng lịch cần đọc sự kiện mà không cần quyền chỉnh sửa. Viết tiêu chí kiểm tra quyền được cấp và hành vi sau khi thu hồi."),
      Map.entry("bk-nist-800-63","Khi thay thiết bị xác thực, cần xác nhận chủ tài khoản và ghi nhận thời điểm vô hiệu hóa thiết bị cũ. Phác thảo biên bản không chứa bí mật."),
      Map.entry("note-0-0","Mật khẩu và mã PIN cùng dựa trên kiến thức. Giải thích vì sao thiết bị sở hữu thêm một yếu tố độc lập."),
      Map.entry("note-0-1","Một giảng viên chỉ được xem lớp mình phụ trách. Bổ sung điều kiện phạm vi lớp vào bảng quyền theo vai trò."),
      Map.entry("note-0-2","Hai người có thể trùng tên. Chọn định danh ổn định để nối hồ sơ khi người học đổi tên."),
      Map.entry("note-0-3","Phiên ứng dụng và phiên nhà cung cấp danh tính có thời hạn riêng. Vẽ hai trục thời gian khi người dùng đăng xuất cục bộ."),
      Map.entry("note-0-4","Hai ứng dụng có thể dùng chung bước xác thực nhưng vẫn phải kiểm tra quyền riêng. Nêu ví dụ quyền khác nhau ở hai ứng dụng."),
      Map.entry("note-0-5","Báo cáo sĩ số chỉ cần số lượng theo lớp. Loại các trường không cần thiết trước khi xuất báo cáo."),
      Map.entry("note-0-6","Một sự kiện cần thời điểm, kết quả và đối tượng thực hiện. Đề xuất cách đối chiếu hai sự kiện mà không ghi nội dung phiên."),
      Map.entry("note-1-0","Ứng dụng gửi thông điệp qua nhiều tầng. Chỉ ra tầng chịu trách nhiệm chuyển khung giữa hai máy cùng mạng."),
      Map.entry("note-1-1","TCP giữ thứ tự byte, còn UDP giữ ranh giới thông điệp. Chọn phương án cho truyền tệp và giải thích."),
      Map.entry("note-1-2","Bảng đường đi có thể chứa cả tuyến mặc định và tuyến cụ thể. Minh họa nguyên tắc ưu tiên tiền tố dài nhất."),
      Map.entry("note-1-3","Các máy dùng chung kênh vô tuyến phải chia sẻ thời gian phát. Giải thích vì sao thêm máy có thể làm giảm thông lượng."),
      Map.entry("note-1-4","Gửi 8 megabit qua đường 4 megabit mỗi giây cần ít nhất 2 giây. Nêu các thành phần trễ chưa được tính."),
      Map.entry("note-1-5","Bộ nhớ đệm DNS giảm số lần hỏi lại. Mô tả ảnh hưởng của thời gian lưu khi địa chỉ máy chủ đổi."),
      Map.entry("note-1-6","Âm thanh trực tuyến nhạy với biến thiên độ trễ. Dùng dòng thời gian minh họa tác dụng của bộ đệm phát."),
      Map.entry("note-2-0","Chuyển yêu cầu tìm nhanh thành một tiêu chí có số lượng bản ghi và thời gian phản hồi đo được."),
      Map.entry("note-2-1","Tách tính điểm khỏi phần hiển thị để có thể kiểm tra quy tắc làm tròn mà không cần trình duyệt."),
      Map.entry("note-2-2","Chia miền điểm thành nhóm hợp lệ và không hợp lệ. Chọn các giá trị sát 0 và 10 để kiểm tra biên."),
      Map.entry("note-2-3","Hai nhánh cùng thay đổi một thông báo. Đề xuất cách xác nhận bản hợp nhất vẫn giữ đúng cả hai ngôn ngữ."),
      Map.entry("note-2-4","Một danh mục hỗ trợ nhiều cách sắp xếp. Dùng chiến lược so sánh riêng cho từng cách để tránh lặp vòng duyệt."),
      Map.entry("note-2-5","Khi rà soát hàm tính trung bình, hãy kiểm tra trường hợp danh sách rỗng trước khi đánh giá hiệu năng."),
      Map.entry("note-2-6","Một kiểm thử phụ thuộc ngày hiện tại có thể thất bại lúc nửa đêm. Đề xuất đồng hồ cố định cho quy trình tự động."),
      Map.entry("note-2-7","Khi dịch vụ thông báo chậm, kết quả tra cứu vẫn phải hiển thị. Xác định ranh giới xử lý lỗi."),
      Map.entry("note-3-0","Phép chọn giữ các dòng thỏa điều kiện, phép chiếu giữ các thuộc tính cần thiết. Biểu diễn danh sách tên lớp đang mở."),
      Map.entry("note-3-1","Một sinh viên có nhiều lần đăng ký. Mô hình hóa quan hệ giữa người học, lớp và lần đăng ký."),
      Map.entry("note-3-2","Phép nối ngoài giữ cả lớp chưa có sinh viên. Giải thích khác biệt giữa đếm dòng và đếm mã sinh viên."),
      Map.entry("note-3-3","Tên giảng viên lặp ở nhiều lớp gây bất thường khi cập nhật. Tách quan hệ theo mã giảng viên."),
      Map.entry("note-3-4","Hai yêu cầu cùng đọc số chỗ cuối cùng. Mô tả điều kiện để chỉ một giao dịch được ghi nhận thành công."),
      Map.entry("note-3-5","Chỉ mục giúp tìm kiếm nhưng tăng chi phí ghi. Chọn cột dựa trên tần suất lọc và độ chọn lọc."),
      Map.entry("note-4-0","Hai tiến trình độc lập thường có không gian địa chỉ riêng. Mô tả một trường hợp cần trao đổi dữ liệu."),
      Map.entry("note-4-1","Trang chưa hiện diện có thể gây lỗi trang. Liệt kê các bước nạp trang trước khi tiếp tục lệnh đang chạy."),
      Map.entry("note-4-2","Đường dẫn tương đối phụ thuộc thư mục làm việc. Cho ví dụ hai đường dẫn cùng trỏ đến một tệp."),
      Map.entry("note-4-3","Với hai tác vụ dài 2 và 8 đơn vị, so sánh thời gian chờ theo hai thứ tự chạy không ngắt."),
      Map.entry("note-4-4","Hai luồng cùng tăng bộ đếm có thể ghi đè kết quả. Minh họa thứ tự đọc và ghi rồi xác định vùng cần bảo vệ."),
      Map.entry("note-5-0","Trong Java, hai chuỗi khác đối tượng có thể cùng nội dung. Phân biệt so sánh tham chiếu và equals."),
      Map.entry("note-5-1","Hàng đợi phục vụ theo thứ tự đến. So sánh với ngăn xếp dùng cho thao tác hoàn tác."),
      Map.entry("note-5-2","Sắp theo tên sau khi đã xếp theo lớp. Giải thích khi nào thuật toán ổn định giữ được thứ tự lớp của các tên trùng."),
      Map.entry("note-5-3","Tổng danh sách rỗng bằng 0. Viết quan hệ giữa tổng danh sách và tổng phần đuôi để bảo đảm đệ quy dừng."),
      Map.entry("note-5-4","Một lớp học không thể có sĩ số âm. Chỉ ra nơi kiểm tra ràng buộc khi tạo và cập nhật đối tượng."),
      Map.entry("note-5-5","Nhiều loại tài liệu có thể cùng cung cấp thao tác mô tả. Thiết kế giao diện chung và hai cách thực hiện."),
      Map.entry("note-5-6","Tệp không tồn tại và tệp sai định dạng cần thông báo khác nhau. Phân loại lỗi có thể khôi phục."),
      Map.entry("note-5-7","Kiểm tra hàm tính tín chỉ với danh sách rỗng, một học phần và một lần học lại. Xác định kết quả mong đợi."),
      Map.entry("note-6-0","Với hai lần tung đồng xu cân đối độc lập, liệt kê bốn kết quả và tính xác suất xuất hiện đúng một mặt ngửa."),
      Map.entry("note-6-1","Hai vectơ cùng phương không tạo được cơ sở của mặt phẳng. Kiểm tra bằng một tổ hợp tuyến tính bằng không."),
      Map.entry("note-6-2","Đạo hàm biểu diễn tốc độ thay đổi tức thời. So sánh độ dốc dây cung và tiếp tuyến của hàm bình phương tại 1."),
      Map.entry("note-6-3","Trong phần tóm tắt tiếng Anh, phân biệt câu nêu mục tiêu với câu mô tả kết quả. Viết mỗi loại một câu."),
      Map.entry("note-6-4","Đối chiếu 入力 và 出力 trong mô tả một hàm. Viết chú thích ngắn cho dữ liệu đầu vào và đầu ra."),
      Map.entry("note-6-5","Tách kết quả quan sát khỏi phần diễn giải. Viết lại một kết luận có nêu kích thước mẫu và giới hạn khảo sát."));
  private static final List<Map<String,Object>> CATALOG = catalog();

  private static List<Map<String,Object>> catalog() {
    var rows = new java.util.ArrayList<Map<String,Object>>();
    for(var ref:REFERENCES) {
      var row=new java.util.LinkedHashMap<>(ref);
      int subject=switch(ref.get("courseCode").toString()){case "IT3080" -> 1; case "IT3070" -> 4; default -> 0;};
      row.put("subject", SUBJECTS.get(subject));
      row.put("language","English");
      row.put("year",ref.get("id").equals("bk-richer-oauth")?"2017":"");
      row.put("description","Phiếu đọc và câu hỏi thảo luận về "+SUBJECTS.get(subject).toLowerCase(Locale.ROOT)+". Không bao gồm bản sách gốc.");
      rows.add(row);
    }
    for(int i=0;i<TOPICS.size();i++) {
      int j=0;
      for(String topic:TOPICS.get(i).split("[|]")) {
        var row=new java.util.LinkedHashMap<String,Object>();
        row.put("id","note-"+i+"-"+j);
        row.put("courseCode",i==6?List.of("HP1013","HP1002","HP1001","HP1018","JP3110","").get(j):CODES.get(i));
        row.put("title",topic+" · "+List.of("Bài đọc","Tình huống","Câu hỏi ôn tập").get(j%3));
        row.put("subject",SUBJECTS.get(i));
        row.put("authors",List.of("Ngô Thảo Vy","Phạm Minh Sơn","Lý Thu An","Vũ Gia Linh").get((i+j)%4));
        row.put("year",String.valueOf(2023+(i+j)%4));
        row.put("publisherYear",row.get("year"));
        row.put("language","Tiếng Việt");
        row.put("accessTier",j==4?"TEACHING_RESOURCE":j==5?"RESTRICTED_LAB":"PUBLIC_CATALOG");
        row.put("availabilityLabel","Bài đọc trực tuyến");
        row.put("description","Tài liệu tự học về "+topic.toLowerCase(Locale.ROOT)+" qua ví dụ trong lĩnh vực "+SUBJECTS.get(i).toLowerCase(Locale.ROOT)+".");
        rows.add(row);
        j++;
      }
    }
    for(var row:rows) {
      com.hust.sso.core.web.AcademicData.COURSES.stream()
          .filter(c -> c.code().equals(row.get("courseCode")))
          .findFirst().ifPresent(c -> row.put("course", c.summary()));
    }
    return List.copyOf(rows);
  }

  private final LabSessionStore sessionStore;

  public DigitalLibraryController(LabSessionStore sessionStore) {
    this.sessionStore = sessionStore;
  }

  @GetMapping("/api/books")
  @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')")
  public ResponseEntity<List<Map<String, Object>>> searchBooks(
      @RequestParam(name = "q", required = false) String q, HttpServletRequest request) {
    touchActivity(request);
    if (q == null || q.isBlank()) {
      return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(CATALOG);
    }
    String needle = q.trim().toLowerCase(Locale.ROOT);
    List<Map<String, Object>> filtered =
        CATALOG.stream()
            .filter(
                book ->
                    String.valueOf(book.get("title")).toLowerCase(Locale.ROOT).contains(needle)
                        || String.valueOf(book.get("authors"))
                            .toLowerCase(Locale.ROOT)
                            .contains(needle)
                        || String.valueOf(book.get("courseCode"))
                            .toLowerCase(Locale.ROOT)
                            .contains(needle))
            .toList();
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(filtered);
  }

  @GetMapping("/api/resources/{resourceId}")
  @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')")
  public ResponseEntity<Map<String, Object>> getResource(
      @PathVariable("resourceId") String resourceId,
      HttpServletRequest request,
      Authentication authentication) {
    touchActivity(request);
    Map<String, Object> match =
        CATALOG.stream()
            .filter(item -> resourceId.equals(item.get("id")))
            .findFirst()
            .orElse(null);
    if (match == null) {
      return ResponseEntity.status(HttpStatus.NOT_FOUND)
          .body(Map.of("error", "not_found", "message", "Không tìm thấy tài nguyên."));
    }

    String tier = String.valueOf(match.get("accessTier"));
    List<String> roles = LabRoleMapper.extractRoles(authentication);
    if ("TEACHING_RESOURCE".equals(tier)
        && !(roles.contains("TEACHER") || roles.contains("ADMIN"))) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN)
          .header(HttpHeaders.CACHE_CONTROL, "no-store")
          .body(
              Map.of(
                  "error",
                  "forbidden",
                  "requiredRole",
                  "TEACHER hoặc ADMIN",
                  "message",
                  "Tài nguyên giảng dạy chỉ mở cho TEACHER hoặc ADMIN."));
    }
    if ("RESTRICTED_LAB".equals(tier) && !roles.contains("ADMIN")) {
      return ResponseEntity.status(HttpStatus.FORBIDDEN)
          .header(HttpHeaders.CACHE_CONTROL, "no-store")
          .body(
              Map.of(
                  "error",
                  "forbidden",
                  "requiredRole",
                  "ADMIN",
                  "message",
                  "Hồ sơ lab hạn chế chỉ mở cho ADMIN."));
    }

    var text=NOTES.get(resourceId);
    Map<String,Object> detail=Map.of("id",resourceId,"title",match.get("title"),"accessTier",tier,
        "summary",text,"referenceUrl","/api/resources/"+resourceId);
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(detail);
  }

  private void touchActivity(HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    if (session != null) {
      sessionStore.touchBusinessActivity(session.getId(), Instant.now());
    }
  }
}
