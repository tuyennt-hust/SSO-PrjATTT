package com.hust.sso.student;

import com.hust.sso.core.web.LabPublicIdentity;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.security.LabRoleMapper;
import com.hust.sso.core.session.LabSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Student Portal business and observability endpoints per {@code docs/API_CONTRACT.md}.
 */
@RestController
public class StudentPortalController {

  private final LabBffProperties properties;
  private final LabSessionStore sessionStore;

  public StudentPortalController(LabBffProperties properties, LabSessionStore sessionStore) {
    this.properties = properties;
    this.sessionStore = sessionStore;
  }

  @GetMapping("/api/profile")
  @PreAuthorize("hasRole('STUDENT')")
  public ResponseEntity<Map<String, Object>> getProfile(HttpServletRequest request) {
    touchActivity(request);
    Map<String, Object> profile = new LinkedHashMap<>();
    profile.put("studentId", "SV-SIM-20229901");
    profile.put("fullName", "Nguyễn Minh Hoàng (Giả lập)");
    profile.put("email", "lab-student@lab.hust-sso.test");
    profile.put("faculty", "Trường CNTT & TT (Mô phỏng)");
    profile.put("program", "Kỹ thuật Phần mềm (Giả lập)");
    profile.put("cpa", 3.48);
    profile.put("earnedCredits", 96);
    profile.put("totalCredits", 132);
    profile.put("semester", "2026.1 (Giả lập)");
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(profile);
  }

  @GetMapping("/api/grades")
  @PreAuthorize("hasRole('STUDENT')")
  public ResponseEntity<List<Map<String, Object>>> getGrades(HttpServletRequest request) {
    touchActivity(request);
    List<Map<String, Object>> rows =
        List.of(
            Map.of(
                "code", "IT4015",
                "titleVi", "Nhập môn An toàn thông tin",
                "credits", 3,
                "midtermSynthetic", 8.5,
                "finalSynthetic", 9.0,
                "letterSynthetic", "A"),
            Map.of(
                "code", "IT3080",
                "titleVi", "Mạng máy tính",
                "credits", 3,
                "midtermSynthetic", 8.0,
                "finalSynthetic", 8.5,
                "letterSynthetic", "B+"),
            Map.of(
                "code", "IT3070",
                "titleVi", "Nguyên lý hệ điều hành",
                "credits", 3,
                "midtermSynthetic", 7.5,
                "finalSynthetic", 8.0,
                "letterSynthetic", "B"),
            Map.of(
                "code", "IT3020",
                "titleVi", "Toán rời rạc",
                "credits", 3,
                "midtermSynthetic", 9.0,
                "finalSynthetic", 9.5,
                "letterSynthetic", "A+"),
            Map.of(
                "code", "JP3110",
                "titleVi", "Tiếng Nhật chuyên ngành 1",
                "credits", 3,
                "midtermSynthetic", 8.0,
                "finalSynthetic", 8.5,
                "letterSynthetic", "B+"));
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(rows);
  }

  @GetMapping("/api/schedule")
  @PreAuthorize("hasRole('STUDENT')")
  public ResponseEntity<List<Map<String, Object>>> getSchedule(HttpServletRequest request) {
    touchActivity(request);
    List<Map<String, Object>> slots =
        List.of(
            Map.of(
                "day", "Thứ Hai",
                "timeRange", "08:25 – 10:05",
                "courseCode", "IT4015",
                "courseTitle", "Nhập môn An toàn thông tin",
                "roomSynthetic", "B1-304 (Giả lập)"),
            Map.of(
                "day", "Thứ Ba",
                "timeRange", "12:30 – 14:55",
                "courseCode", "IT3080",
                "courseTitle", "Mạng máy tính",
                "roomSynthetic", "D3-201 (Giả lập)"),
            Map.of(
                "day", "Thứ Tư",
                "timeRange", "09:20 – 11:45",
                "courseCode", "IT4082",
                "courseTitle", "Kỹ thuật phần mềm",
                "roomSynthetic", "TC-405 (Giả lập)"),
            Map.of(
                "day", "Thứ Năm",
                "timeRange", "14:10 – 16:40",
                "courseCode", "JP3110",
                "courseTitle", "Tiếng Nhật chuyên ngành 1",
                "roomSynthetic", "D6-102 (Giả lập)"));
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(slots);
  }

  @GetMapping("/api/account")
  @PreAuthorize("hasAnyRole('STUDENT', 'TEACHER', 'ADMIN')")
  public ResponseEntity<Map<String, Object>> getAccount(
      HttpServletRequest request, Authentication authentication) {
    touchActivity(request);
    List<String> roles = LabRoleMapper.extractRoles(authentication);
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("username", LabPublicIdentity.username(authentication));
    body.put("displayName", LabPublicIdentity.displayName(authentication) + " (Giả lập)");
    body.put("role", LabRoleMapper.primaryRole(roles));
    body.put("roles", roles);
    body.put("appOrigin", properties.getOrigin());
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(body);
  }

  @GetMapping("/api/visualizer/events")
  @PreAuthorize("hasRole('ADMIN')")
  public ResponseEntity<Map<String, Object>> getVisualizerEvents() {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("source", "student-portal");
    body.put("events", List.of());
    body.put("observedAt", Instant.now().toString());
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(body);
  }

  @GetMapping("/visualizer/probe/start")
  public ResponseEntity<Map<String, Object>> probeStart() {
    return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED)
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .body(Map.of("status", "unknown", "message", "Probe OIDC tích hợp ở mốc TV3/IdP."));
  }

  @GetMapping("/visualizer/probe/callback")
  public ResponseEntity<Map<String, Object>> probeCallback() {
    return ResponseEntity.status(HttpStatus.NOT_IMPLEMENTED)
        .header(HttpHeaders.CACHE_CONTROL, "no-store")
        .body(Map.of("status", "unknown"));
  }

  private void touchActivity(HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    if (session != null) {
      sessionStore.touchBusinessActivity(session.getId(), Instant.now());
    }
  }
}
