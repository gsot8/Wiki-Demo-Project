package com.example.demo.controller;

import com.example.demo.model.PageDraft;
import com.example.demo.model.WikiPage;
import com.example.demo.repository.DraftRepository;
import com.example.demo.repository.PageRepository;
import com.example.demo.service.GptService;
import com.example.demo.service.TablesService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/pages")
@CrossOrigin("*")
public class PageController {

    @Autowired
    private PageRepository repository;

    @Autowired
    private DraftRepository draftRepository;

    @Autowired
    private GptService gptService;

    @Autowired
    private TablesService tablesService;

    // --- ОСНОВНЫЕ СТРАНИЦЫ ---

    @GetMapping
    public List<WikiPage> getAllPages() {
        return repository.findAll();
    }

    @PostMapping
    public WikiPage savePage(@RequestBody WikiPage page) {
        WikiPage savedPage = repository.save(page);
        if (savedPage.getId() != null) {
            draftRepository.deleteById(savedPage.getId());
        }
        return savedPage;
    }

    @GetMapping("/{id}")
    public WikiPage getPage(@PathVariable Long id) {
        return repository.findById(id).orElse(null);
    }

    // --- ЧЕРНОВИКИ (АВТОСОХРАНЕНИЕ) ---

    @PostMapping("/{id}/draft")
    public PageDraft saveDraft(@PathVariable Long id, @RequestBody Object content) {
        // Сначала пытаемся найти существующий черновик, чтобы обновить его, а не создавать дубль
        PageDraft draft = draftRepository.findById(id).orElse(new PageDraft());
        draft.setPageId(id);
        draft.setContent(content);
        return draftRepository.save(draft);
    }

    @GetMapping("/{id}/draft")
    public PageDraft getDraft(@PathVariable Long id) {
        return draftRepository.findById(id).orElse(null);
    }

    // --- ИНТЕЛЛЕКТ И ТАБЛИЦЫ ---

    @GetMapping("/ai/generate")
    public String askAi(@RequestParam String prompt) {
        return gptService.generateContent(prompt);
    }

    @GetMapping("/{id}/summary")
    public String getPageSummary(@PathVariable Long id) {
        WikiPage page = repository.findById(id).orElseThrow();
        String prompt = "Прочитай текст вики-статьи и напиши краткое резюме из 2 предложений: " + page.getContent();
        return gptService.generateContent(prompt);
    }

    @GetMapping("/external-tables/{tableId}/{viewId}")
    public List<Map<String, Object>> getExternalTableData(
            @PathVariable String tableId,
            @PathVariable String viewId
    ) {
        return tablesService.getTableData(tableId, viewId);
    }

    @PatchMapping("/external-tables/{tableId}/records/{recordId}")
    public Map<String, Object> patchExternalTableRecord(
            @PathVariable String tableId,
            @PathVariable String recordId,
            @RequestBody Map<String, Object> body
    ) {
        Object fieldsObj = body.get("fields");
        if (!(fieldsObj instanceof Map)) {
            throw new IllegalArgumentException("Request body must contain object field 'fields'");
        }

        @SuppressWarnings("unchecked")
        Map<String, Object> fields = (Map<String, Object>) fieldsObj;

        return tablesService.patchRecord(tableId, recordId, fields);
    }

    // --- СВЯЗИ ---

    @GetMapping("/{id}/backlinks")
    public List<WikiPage> getBacklinks(@PathVariable Long id) {
        return repository.findByContentContaining("/pages/" + id);
    }

    // --- ОБРАБОТКА КОНФЛИКТА ВЕРСИЙ ---

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public Map<String, String> handleOptimisticLock(ObjectOptimisticLockingFailureException e) {
        return Map.of(
                "message",
                "Ой! Кто-то другой уже сохранил эту страницу. Пожалуйста, скопируйте свой текст и обновите страницу."
        );
    }
}