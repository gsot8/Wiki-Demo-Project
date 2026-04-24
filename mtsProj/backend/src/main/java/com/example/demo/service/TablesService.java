package com.example.demo.service;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class TablesService {

    private final WebClient webClient;

    public TablesService(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder
                .baseUrl("https://tables.mws.ru/fusion/v1")
                .defaultHeader("Authorization", "Bearer uskLgBHYcZXOGNPHcKK5RMT")
                .build();
    }

    /**
     * Получает список всех таблиц
     */
    public Map<String, Object> getAllTables() {
        return webClient.get()
                .uri("/datasheets")
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block();
    }

    /**
     * Получает данные таблицы.
     * Возвращает список объектов вида:
     * {
     *   "recordId": "...",
     *   "fields": { ... }
     * }
     */
    public List<Map<String, Object>> getTableData(String tableId, String viewId) {
        Map<String, Object> response = webClient.get()
                .uri(uriBuilder -> uriBuilder
                        .path("/datasheets/{dstId}/records")
                        .queryParam("viewId", viewId)
                        .queryParam("fieldKey", "name")
                        .build(tableId))
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block();

        if (response != null && response.get("data") instanceof Map) {
            Map<?, ?> data = (Map<?, ?>) response.get("data");

            @SuppressWarnings("unchecked")
            List<Map<String, Object>> records = (List<Map<String, Object>>) data.get("records");

            if (records != null) {
                return records.stream()
                        .map(record -> {
                            Map<String, Object> result = new HashMap<>();
                            result.put("recordId", record.get("recordId"));
                            result.put("fields", record.get("fields"));
                            return result;
                        })
                        .collect(Collectors.toList());
            }
        }

        return Collections.emptyList();
    }

    /**
     * Обновляет одну запись в таблице MWS
     */
    public Map<String, Object> patchRecord(String tableId, String recordId, Map<String, Object> fields) {
        Map<String, Object> body = new HashMap<>();
        body.put("records", List.of(
                Map.of(
                        "recordId", recordId,
                        "fields", fields
                )
        ));
        body.put("fieldKey", "name");

        return webClient.patch()
                .uri("/datasheets/{dstId}/records", tableId)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {})
                .block();
    }
}