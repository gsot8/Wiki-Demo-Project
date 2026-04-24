package com.example.demo.model;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDateTime;

@Entity
@Data
public class PageDraft {
    @Id
    private Long pageId; // ID страницы, к которой привязан черновик

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Object content;

    private LocalDateTime lastUpdated;

    @PreUpdate
    @PrePersist
    public void updateTime() {
        this.lastUpdated = LocalDateTime.now();
    }
}