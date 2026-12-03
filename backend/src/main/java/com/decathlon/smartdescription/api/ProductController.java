package com.decathlon.smartdescription.api;

import com.decathlon.smartdescription.catalog.ProductCatalog;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class ProductController {
    private final ProductCatalog catalog;

    public ProductController(ProductCatalog catalog) {
        this.catalog = catalog;
    }

    @GetMapping("/api/products")
    public Map<String, JsonNode> getProducts() {
        return Map.of("products", catalog.all());
    }

    @GetMapping("/api/health")
    public Map<String, String> health() {
        return Map.of("status", "up", "service", "decathlon-smart-description");
    }
}
