package com.hust.sso.student;

import com.hust.sso.core.web.LabPublicIdentity;

import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.web.AcademicData;
import com.hust.sso.core.web.AcademicIdentity;
import com.hust.sso.core.security.LabRoleMapper;
import com.hust.sso.core.session.LabSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpHeaders;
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
  public ResponseEntity<Map<String, Object>> getProfile(HttpServletRequest request, Authentication authentication) {
    touchActivity(request);
    Map<String, Object> profile = new LinkedHashMap<>();
    var rows = AcademicData.grades();
    profile.put("studentId", AcademicIdentity.student(authentication, "id", "SV000001"));
    profile.put("fullName", AcademicIdentity.name(authentication,"STUDENT"));
    profile.put("birth", AcademicIdentity.student(authentication, "birth", "15/03/2005"));
    profile.put("cohort", AcademicIdentity.student(authentication, "cohort", "K68"));
    profile.put("className", AcademicIdentity.student(authentication, "class", "CNTT 02"));
    profile.put("email", "sinhvien@example.edu");
    profile.put("faculty", "Trường Công nghệ thông tin và Truyền thông");
    profile.put("program", "Công nghệ thông tin");
    profile.put("education", "Chính quy");
    profile.put("status", "Đang học");
    profile.put("cpa", AcademicData.average(rows));
    profile.put("earnedCredits", AcademicData.credits(rows));
    profile.put("totalCredits", 132);
    profile.put("semester", AcademicData.TERM);
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(profile);
  }

  @GetMapping("/api/grades")
  @PreAuthorize("hasRole('STUDENT')")
  public ResponseEntity<List<Map<String, Object>>> getGrades(HttpServletRequest request) {
    touchActivity(request);
    var rows = AcademicData.grades();
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(rows);
  }

  @GetMapping("/api/schedule")
  @PreAuthorize("hasRole('STUDENT')")
  public ResponseEntity<List<Map<String, Object>>> getSchedule(HttpServletRequest request) {
    touchActivity(request);
    var slots = AcademicData.schedule();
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
    body.put("displayName", AcademicIdentity.name(authentication, LabRoleMapper.primaryRole(roles)));
    body.put("role", LabRoleMapper.primaryRole(roles));
    body.put("roles", roles);
    body.put("appOrigin", properties.getOrigin());
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(body);
  }

  private void touchActivity(HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    if (session != null) {
      sessionStore.touchBusinessActivity(session.getId(), Instant.now());
    }
  }
}
