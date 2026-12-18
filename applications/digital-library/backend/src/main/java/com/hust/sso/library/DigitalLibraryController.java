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

  private static final List<Map<String, Object>> CATALOG =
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

    Map<String, Object> detail =
        Map.of(
            "id",
            match.get("id"),
            "title",
            match.get("title"),
            "accessTier",
            tier,
            "summary",
            "Tóm tắt tham chiếu học thuật cho học phần "
                + match.get("courseCode")
                + " (Dữ liệu mô phỏng HUST SSO Lab).",
            "referenceUrl",
            "https://library.hust.edu.vn");
    return ResponseEntity.ok().header(HttpHeaders.CACHE_CONTROL, "no-store").body(detail);
  }

  private void touchActivity(HttpServletRequest request) {
    HttpSession session = request.getSession(false);
    if (session != null) {
      sessionStore.touchBusinessActivity(session.getId(), Instant.now());
    }
  }
}
