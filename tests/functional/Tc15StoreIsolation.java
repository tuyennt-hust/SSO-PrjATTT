import com.hust.sso.core.config.LabBffProperties;
import com.hust.sso.core.session.LabSessionRecord;
import com.hust.sso.core.session.LabSessionStore;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.UUID;

/** Offline TC15 fixture. Only aggregate counts leave the process. */
public final class Tc15StoreIsolation {
  public static void main(String[] args) {
    var now = Instant.parse("2026-12-19T07:08:00Z");
    var stores = new LinkedHashMap<String, LabSessionStore>();
    var records = new LinkedHashMap<String, LabSessionRecord>();
    for (var app : List.of("student-portal", "elearning", "digital-library")) {
      var properties = new LabBffProperties();
      properties.setAppId(app);
      properties.setRegistrationId(app);
      var store = new LabSessionStore(properties);
      var record = new LabSessionRecord(UUID.randomUUID().toString(), app, "fixture", "Fixture",
          List.of("STUDENT"), now, now, now.plusSeconds(600), "https://fixture.invalid", app,
          "shared-synthetic-subject-session", "ID Token", now.plusSeconds(180), now);
      if (!store.save(record, now)) throw new AssertionError("Local save failed");
      stores.put(app, store);
      records.put(app, record);
    }

    int rejected = 0;
    for (var target : stores.entrySet()) {
      var store = target.getValue();
      for (var source : records.entrySet()) {
        if (target.getKey().equals(source.getKey())) continue;
        var foreign = source.getValue().localSessionId();
        if (store.peekValid(foreign, now.plusSeconds(1)).isPresent()
            || store.touchBusinessActivity(foreign, now.plusSeconds(2)).isPresent()) {
          throw new AssertionError("Foreign session accepted");
        }
        rejected++;
      }
      var own = records.get(target.getKey());
      if (!store.peekValid(own.localSessionId(), now.plusSeconds(3)).filter(own::equals).isPresent()
          || store.touchBusinessActivity(own.localSessionId(), now.plusSeconds(4)).isEmpty()) {
        throw new AssertionError("Local control failed");
      }
    }
    System.out.println("TC15 local=" + stores.size() + " foreignRejected=" + rejected);
  }
}
