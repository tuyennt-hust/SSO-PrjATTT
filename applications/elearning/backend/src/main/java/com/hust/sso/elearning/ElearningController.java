package com.hust.sso.elearning;

import com.hust.sso.core.session.LabSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.List;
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
    List<Map<String, Object>> courses =
        List.of(
            Map.of(
                "code", "IT4015",
                "titleVi", "Nhập môn An toàn thông tin",
                "credits", 3,
                "department", "SoICT",
                "semester", "2026.1 (Giả lập)",
                "syntheticProgressPct", 78,
                "syntheticInstructor", "TS. Trần Quốc Việt (Giả lập)",
                "nextDeadlineLabel", "Báo cáo OIDC Threat Model · Thứ Sáu"),
            Map.of(
                "code", "IT3080",
                "titleVi", "Mạng máy tính",
                "credits", 3,
                "department", "SoICT",
                "semester", "2026.1 (Giả lập)",
                "syntheticProgressPct", 65,
                "syntheticInstructor", "ThS. Phạm Lan Anh (Giả lập)",
                "nextDeadlineLabel", "Bài tập TLS Handshake · Thứ Ba"),
            Map.of(
                "code", "IT3070",
                "titleVi", "Nguyên lý hệ điều hành",
                "credits", 3,
                "department", "SoICT",
                "semester", "2026.1 (Giả lập)",
                "syntheticProgressPct", 84,
                "syntheticInstructor", "TS. Lê Hải Nam (Giả lập)",
                "nextDeadlineLabel", "Lab Process Isolation · Đã nộp (Giả lập)"),
            Map.of(
                "code", "IT4240",
                "titleVi", "Quản trị dự án công nghệ thông tin",
                "credits", 3,
                "department", "SoICT",
                "semester", "2026.1 (Giả lập)",
                "syntheticProgressPct", 54,
                "syntheticInstructor", "TS. Trần Quốc Việt (Giả lập)",
                "nextDeadlineLabel", "Phân tích kiểm soát truy cập RBAC"));
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(courses);
  }

  @GetMapping("/api/materials")
  @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')")
  public ResponseEntity<List<Map<String, Object>>> getMaterials(HttpServletRequest request) {
    touchActivity(request);
    List<Map<String, Object>> materials =
        List.of(
            Map.of(
                "id", "mat-it4015-01",
                "courseCode", "IT4015",
                "title", "Chương 4: Xác thực tập trung với OAuth 2.0 & OIDC",
                "kind", "PDF Slide (GL)",
                "updatedAt", "2026-12-08"),
            Map.of(
                "id", "mat-it3080-02",
                "courseCode", "IT3080",
                "title", "Thực hành TLS 1.3 & X.509 Trust Chain",
                "kind", "Lab Guide (GL)",
                "updatedAt", "2026-12-05"),
            Map.of(
                "id", "mat-it4240-03",
                "courseCode", "IT4240",
                "title", "Mô hình hóa đe dọa STRIDE cho Web BFF",
                "kind", "Reading (GL)",
                "updatedAt", "2026-12-10"));
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(materials);
  }

  @GetMapping("/api/assignments")
  @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')")
  public ResponseEntity<List<Map<String, Object>>> getAssignments(HttpServletRequest request) {
    touchActivity(request);
    List<Map<String, Object>> assignments =
        List.of(
            Map.of(
                "id", "asg-it4015-01",
                "courseCode", "IT4015",
                "title", "Thiết kế luồng Authorization Code + PKCE S256",
                "dueLabel", "Thứ Sáu · 23:59 (Giả lập)",
                "statusLabel", "Đang mở (Giả lập)"),
            Map.of(
                "id", "asg-it3080-02",
                "courseCode", "IT3080",
                "title", "Phân tích gói tin TLS Handshake",
                "dueLabel", "Thứ Ba · 18:00 (Giả lập)",
                "statusLabel", "Đã nộp (Giả lập)"));
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(assignments);
  }

  @GetMapping("/api/teacher")
  @PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
  public ResponseEntity<Map<String, Object>> getTeacherArea(HttpServletRequest request) {
    touchActivity(request);
    Map<String, Object> body =
        Map.of(
            "department", "Khoa Khoa học Máy tính · SoICT (Giả lập)",
            "managedCourses", 4,
            "pendingSubmissions", 12,
            "note", "Khu vực giảng viên được bảo vệ bởi RBAC (yêu cầu TEACHER hoặc ADMIN).");
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(body);
  }

  private void touchActivity(HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    if (session != null) {
      sessionStore.touchBusinessActivity(session.getId(), Instant.now());
    }
  }
}
