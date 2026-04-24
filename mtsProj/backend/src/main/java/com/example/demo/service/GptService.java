package com.example.demo.service;

import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import java.util.Map;
import java.util.List;

@Service
public class GptService {

    private final WebClient webClient;

    // Используем ПРАВИЛЬНЫЙ ключ из документации GPT
    private final String apiKey = "sk-ewgiaPC3A6pPDYHwR8siVA";

    public GptService(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.baseUrl("https://api.gpt.mws.ru/v1").build();
    }

    public String generateContent(String prompt) {
        // Используем одну из доступных моделей из документации: mws-gpt-alpha
        Map<String, Object> body = Map.of(
                "model", "mws-gpt-alpha",
                "messages", List.of(
                        Map.of("role", "system", "content", "Ты эксперт по написанию вики-статей."),
                        Map.of("role", "user", "content", prompt)
                ),
                "temperature", 0.6
        );

        try {
            return webClient.post()
                    .uri("/chat/completions")
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .bodyValue(body)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .map(response -> {
                        // Безопасное извлечение текста ответа
                        if (response != null && response.containsKey("choices")) {
                            List<?> choices = (List<?>) response.get("choices");
                            if (!choices.isEmpty()) {
                                Map<?, ?> firstChoice = (Map<?, ?>) choices.get(0);
                                Map<?, ?> message = (Map<?, ?>) firstChoice.get("message");
                                return (String) message.get("content");
                            }
                        }
                        return "AI вернул пустой ответ.";
                    })
                    .block();
        } catch (Exception e) {
            // Логируем ошибку для отладки
            System.err.println("Детали ошибки GPT: " + e.getMessage());
            return "Ошибка при вызове GPT: " + e.getMessage();
        }
    }
}