package com.hust.sso.core.web;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Forwards SPA client-side routes to {@code index.html} without intercepting
 * {@code /api/**}, {@code /login}, {@code /logout/**}, {@code /oauth2/**},
 * {@code /actuator/**}, {@code /visualizer/**}, or static files with extensions.
 */
@Controller
public class LabSpaFallbackController {

  @RequestMapping({
    "/{path:^(?!api$|login$|logout$|oauth2$|actuator$|visualizer$|assets$|index\\.html$)[^\\.]*}",
    "/{path:^(?!api$|login$|logout$|oauth2$|actuator$|visualizer$|assets$)[^\\.]*}/**"
  })
  public String forwardClientRoute() {
    return "forward:/index.html";
  }
}
