package com.hust.sso.library;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication(scanBasePackages = {"com.hust.sso.library", "com.hust.sso.core"})
public class DigitalLibraryApplication {

  public static void main(String[] args) {
    SpringApplication.run(DigitalLibraryApplication.class, args);
  }
}
