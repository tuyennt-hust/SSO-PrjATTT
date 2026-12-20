package com.hust.sso.elearning;

import com.hust.sso.core.session.LabSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.List;
import java.util.ArrayList;
import com.hust.sso.core.web.AcademicData;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * E-Learning business endpoints per {@code docs/API_CONTRACT.md}.
 */
@RestController
public class ElearningController {

  private final LabSessionStore sessionStore;

  public ElearningController(LabSessionStore sessionStore) {
    this.sessionStore = sessionStore;
  }

  @GetMapping("/api/courses")
  @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')")
  public ResponseEntity<List<Map<String, Object>>> getCourses(HttpServletRequest request) {
    touchActivity(request);
    var courses = AcademicData.COURSES.stream().map(AcademicData.Course::summary).toList();
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(courses);
  }

  @GetMapping("/api/materials")
  @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')")
  public ResponseEntity<List<Map<String, Object>>> getMaterials(HttpServletRequest request) {
    touchActivity(request);
    var materials = new ArrayList<Map<String,Object>>();
    for (var c : AcademicData.COURSES) {
      int week=0;
      for (var lesson : c.lessons()) {
        var title=lesson.substring(0,lesson.indexOf('|'));
        var text=lesson.substring(lesson.indexOf('|')+1);
        week++;
        materials.add(Map.of("id",c.code()+"-"+week,"courseCode",c.code(),"title",title,
            "kind",week%2==0?"Bài thực hành":"Bài đọc","updatedAt","2026-12-08",
            "content",text+"\n\nCâu hỏi thảo luận: "+title+" liên quan thế nào đến hệ thống quản lý lớp học? Nêu một ví dụ và giải thích lựa chọn của bạn."));
      }
    }
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(materials);
  }

  @GetMapping("/api/assignments")
  @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')")
  public ResponseEntity<List<Map<String, Object>>> getAssignments(HttpServletRequest request) {
    touchActivity(request);
    var assignments = new ArrayList<Map<String,Object>>();
    for (var c : AcademicData.COURSES) {
      for (int i=0;i<4;i++) {
        String lesson=c.lessons().get(i%c.lessons().size());
        String topic=lesson.substring(0,lesson.indexOf('|'));
        assignments.add(Map.of("id",c.code()+"-"+i,"courseCode",c.code(),
            "title",List.of("Báo cáo: ","Bài đọc: ","Thảo luận: ","Tổng kết: ").get(i)+topic,
            "published",List.of("2026-12-15","2026-12-08","2026-11-18","2026-12-01").get(i),
            "dueLabel",List.of(c.deadline(),"2026-12-21","2026-11-30","2026-12-12").get(i),
            "statusLabel",List.of("Chưa nộp","Đã nộp","Đã chấm","Quá hạn").get(i),
            "requirements",lesson.substring(lesson.indexOf('|')+1)+" Trình bày trong một trang, kèm ví dụ và nhận xét.",
            "feedback",i==2?"Ví dụ về "+topic.toLowerCase(java.util.Locale.ROOT)+" phù hợp. Cần giải thích rõ giả định trong phần kết luận.":"",
            "mark",i==2?"8,5 / 10":""));
      }
    }
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(assignments);
  }

  @GetMapping("/api/teacher")
  @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
  public ResponseEntity<Map<String, Object>> getTeacherArea(HttpServletRequest request) {
    touchActivity(request);
    var classes = new ArrayList<Map<String,Object>>();
    var names = List.of("Lê Thu An","Phan Anh Dũng","Ngô Minh Châu","Bùi Hải Anh","Vũ Gia Huy","Đỗ Phương Chi");
    for (var c : AcademicData.COURSES.subList(0,4)) {
      var roster = new ArrayList<Map<String,Object>>();
      int index=classes.size();
      for(int i=0;i<names.size();i++) {
        int pos=(i+index)%6;
        var lesson=c.lessons().getFirst();
        roster.add(Map.of("id","SV0"+(101+i),"name",names.get(i),"progress",100-pos*9,
            "status",pos<2?"Đã chấm":pos<5?"Chờ chấm":"Chưa nộp",
            "submission",pos<5?"Bài "+(i+1)+" · "+lesson.substring(0,lesson.indexOf('|'))+"\n"+List.of(
                "Khi mất kết nối, bảng điểm không sẵn sàng. Sửa điểm sai làm mất tính toàn vẹn dù hệ thống vẫn truy cập được.",
                "Trình duyệt tạo yêu cầu HTTP. Với HTTP/1.1, TCP vận chuyển luồng byte, IP định tuyến gói và tầng liên kết chuyển khung trong từng chặng.",
                "Tiến trình sẵn sàng được cấp CPU, chuyển sang chạy, chờ khi đọc đĩa rồi trở về hàng đợi sẵn sàng sau khi đọc xong.",
                "Cho hai sách khác ngôn ngữ. Chọn tiếng Việt chỉ còn một kết quả. Xóa bộ lọc phải khôi phục cả hai nhan đề."
            ).get(index):"",
            "score",pos<2?9-pos:0));
      }
      classes.add(Map.of("course",c.summary(),"roster",roster));
    }
    Map<String,Object> body=Map.of("department","Công nghệ thông tin","managedCourses",classes.size(),
        "pendingSubmissions",12,"classes",classes,"note","Theo dõi tiến độ và bài nộp");
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(body);
  }

  private void touchActivity(HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    if (session != null) {
      sessionStore.touchBusinessActivity(session.getId(), Instant.now());
    }
  }
}
