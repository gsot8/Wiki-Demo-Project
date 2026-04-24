package com.example.demo.repository;

import com.example.demo.model.WikiPage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PageRepository extends JpaRepository<WikiPage, Long> {

    // Твой старый метод может не сработать с типом jsonb,
    // поэтому используем нативный запрос для надежности:
    @Query(value = "SELECT * FROM pages WHERE content::text LIKE %:idString%", nativeQuery = true)
    List<WikiPage> findByContentContaining(@Param("idString") String idString);
}