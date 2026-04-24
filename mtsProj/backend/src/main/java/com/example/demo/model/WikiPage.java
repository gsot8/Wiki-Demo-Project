package com.example.demo.model;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.util.Map;
import java.util.List;

@Entity
@Data
@Table(name = "pages")
public class WikiPage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;

    /**
     * Используем JdbcTypeCode(SqlTypes.JSON)
     * Это позволит фронтенду присылать сложные объекты (блоки для slash-меню),
     * а Hibernate сам сохранит их в Postgres как JSONB.
     */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Object content;

    // Пункт №8: Совместная работа.
    // Если два человека одновременно сохранят — второй получит ошибку версии.
    @Version
    private Integer version;
    // Ссылка на внешнюю таблицу MWS, если она встроена в страницу
    private String externalTableId;
}