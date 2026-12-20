package com.hust.sso.core.web;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AcademicDataTest {
  @Test void consistentData() {
    var courses = AcademicData.COURSES;
    assertEquals(6, courses.size());
    assertEquals("IT4015", courses.getFirst().code());
    assertEquals(10, courses.getFirst().lessons().size());
    var slots = AcademicData.schedule();
    assertEquals(slots.size(), slots.stream().map(r -> r.get("day")+":"+r.get("timeRange")).distinct().count());
    assertEquals(6, slots.stream().map(r -> r.get("courseCode")).distinct().count());
    var results = AcademicData.grades();
    assertEquals(4, results.stream().filter(r -> r.get("points") != null)
        .map(r -> r.get("semester")).distinct().count());
    assertEquals(72, AcademicData.credits(results));
    assertTrue(AcademicData.average(results) > 0 && AcademicData.average(results) <= 4);
    assertEquals("A", AcademicData.letter(8.5));
    assertEquals("B+", AcademicData.letter(8.4));
    assertEquals("F", AcademicData.letter(3.9));
  }
}
