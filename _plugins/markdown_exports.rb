# frozen_string_literal: true

# Use exactly the posts admitted by this build, before Jekyll converts them to HTML.
module Ddzipp
  class MarkdownExports < Jekyll::Generator
    def generate(site)
      site.posts.docs.select(&:write?).each do |post|
        next unless %w[.md .markdown].include?(post.extname.downcase)

        url = post.url.sub(%r{(?:\.html?|/)?\z}, ".md")
        next if url == post.url

        page = Jekyll::PageWithoutAFile.new(site, site.source, File.dirname(url).sub(%r{^/}, ""), File.basename(url, ".md") + ".txt")
        page.data.merge!(
          "permalink" => url, "layout" => nil, "sitemap" => false,
          "source_markdown" => "# #{post.data['title']}\n\n#{post.content.lstrip}"
        )
        # Interpolate as data so code fences and Liquid examples are left intact.
        page.content = "{{ page.source_markdown }}"
        post.data["md_url"] = url
        site.pages << page
      end
    end
  end
end
